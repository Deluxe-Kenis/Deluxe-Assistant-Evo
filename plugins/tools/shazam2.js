/**
 * Plugin : shazam2 (alias: shz, shazamcloud, kenallagu)
 * Fungsi : kenali lagu dari audio/video/VN, cari lagu, lihat detail + LIRIK.
 * Sumber : diambil dari Dino_MD_V2.zip & reze_-_Premium (kode identik di keduanya,
 *          plugins/tools/shazam2.js, memakai API api-cloud.my.id/tools/shazam),
 *          diport ke konvensi plugin HAIMIYA MD (module.exports + run({ m, sock, ... })).
 * Pakai  : .shazam2 (reply audio/video/VN)
 *          .shazam2 <mulai_detik> <panjang_detik>   contoh: .shazam2 10 15
 *          .shazam2 search <judul>                  cari lagu
 *          .shazam2 track <id>                      detail lagu + lirik
 *
 * Beda dengan .shazam (v1, lokal pakai ffmpeg saja, tanpa lirik):
 *   .shazam2 pakai API cloud, hasil lebih lengkap (album, label, tahun, genre,
 *   link Spotify/Apple Music/Shazam) + teks lirik kalau tersedia.
 */
import _m244 from '../../lib/plugins.js'
const { uploadToCatboxFile } = _m244

const API = 'https://api-cloud.my.id/tools/shazam'
const MAX_LYRICS = 3500
const MAX_BYTES = 30 * 1024 * 1024
const MEDIA_TYPES = /audio|video|ptt/i

const clean = (v) => String(v ?? '').replace(/\s+/g, ' ').trim()
const show = (v) => clean(v) || '-'

async function callApi(params) {
  const url = new URL(API)
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v))

  const res = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': 'Mozilla/5.0' },
    signal: AbortSignal.timeout(90000)
  })

  let data = null
  try { data = await res.json() } catch {}

  if (!res.ok || !data || data.status === false) {
    const msg = data?.message || data?.error || `HTTP ${res.status}`
    const err = new Error(String(msg))
    err.notFound = res.status === 404 || /not found|tidak ditemukan|no match/i.test(String(msg))
    throw err
  }
  const result = data.result ?? null
  if (Array.isArray(result) && data.total != null) result.total = data.total
  return result
}

function spotifyLink(uri) {
  const v = clean(uri)
  if (!v) return null
  if (/^https?:\/\//i.test(v)) return v
  const m = v.match(/^spotify:search:(.+)$/i)
  if (m) return `https://open.spotify.com/search/${m[1]}`
  const t = v.match(/^spotify:track:(.+)$/i)
  if (t) return `https://open.spotify.com/track/${t[1]}`
  return null
}

function cleanAppleUrl(u) {
  const raw = clean(u)
  if (!raw) return null
  try {
    const url = new URL(raw.replace(/^intent:\/\//i, 'https://'))
    const i = url.searchParams.get('i')
    url.search = i ? `?i=${i}` : ''
    url.hash = ''
    return url.toString()
  } catch {
    return /^https?:\/\//i.test(raw) ? raw : null
  }
}

function trackText(r) {
  const links = [
    r.share_url ? `Shazam    : ${r.share_url}` : null,
    cleanAppleUrl(r.apple_music_url) ? `Apple     : ${cleanAppleUrl(r.apple_music_url)}` : null,
    spotifyLink(r.spotify_url) ? `Spotify   : ${spotifyLink(r.spotify_url)}` : null
  ].filter(Boolean)

  return [
    `🎵 *${show(r.title)}*`,
    `> ${show(r.artist)}`,
    '',
    `Album     : ${show(r.album)}`,
    `Label     : ${show(r.label)}`,
    `Rilis     : ${show(r.release_year)}`,
    `Genre     : ${show(r.genres)}`,
    `ID        : ${show(r.id)}`,
    `Lirik     : ${r.has_lyrics ? 'Tersedia (dikirim terpisah)' : 'Tidak ada'}`,
    ...(links.length ? ['', ...links] : [])
  ].join('\n')
}

function findMedia(m) {
  const candidates = [m, m.quoted].filter(Boolean)
  for (const c of candidates) {
    const type = String(c.type || '')
    if (MEDIA_TYPES.test(type)) return c
  }
  return null
}

async function sendTrack(m, sock, r, footer) {
  const caption = `${trackText(r)}\n\n_${footer}_`
  if (r.cover) {
    await sock.sendMessage(m.chat, { image: { url: r.cover }, caption }, { quoted: m.msg })
  } else {
    await sock.sendMessage(m.chat, { text: caption }, { quoted: m.msg })
  }

  if (r.has_lyrics && r.lyrics) {
    let lyrics = String(r.lyrics).trim()
    if (lyrics.length > MAX_LYRICS) lyrics = lyrics.slice(0, MAX_LYRICS).trimEnd() + '\n…'
    await sock.sendMessage(m.chat, { text: `📜 *LIRIK* — ${show(r.title)}\n\n${lyrics}` }, { quoted: m.msg })
  }
}

async function doRecognize(m, sock, reply, react, args) {
  const target = findMedia(m)
  if (!target) {
    return reply(
      `🎵 *SHAZAM2*\n\n` +
      `Reply audio / video / voice note dengan perintah ini.\n\n` +
      `*Opsi:*\n` +
      `• <mulai> <detik> — contoh: .shazam2 10 15\n` +
      `• search <judul> — cari lagu\n` +
      `• track <id> — detail + lirik`
    )
  }

  const offset = Math.max(0, parseInt(args[0]) || 0)
  const seconds = Math.min(30, Math.max(3, parseInt(args[1]) || 12))

  await react('🕒')
  const buffer = await target.download()
  if (!buffer?.length) {
    await react('❌')
    return reply('Gagal mengunduh media, coba kirim ulang audionya.')
  }
  if (buffer.length > MAX_BYTES) {
    await react('❌')
    return reply(`File terlalu besar (maks ${MAX_BYTES / 1024 / 1024} MB).`)
  }

  const ext = /video/i.test(String(target.type)) ? 'mp4' : 'mp3'
  const url = await uploadToCatboxFile(buffer, `shazam.${ext}`)

  let result
  try {
    result = await callApi({ action: 'recognize', url, offset, seconds })
  } catch (e) {
    await react('❌')
    if (e.notFound) {
      return reply(
        `Lagu tidak dikenali.\n\n` +
        `Coba bagian lain yang musiknya lebih jelas:\n` +
        `.shazam2 20 15  (mulai detik 20, 15 detik)`
      )
    }
    throw e
  }
  if (!result) {
    await react('❌')
    return reply('Lagu tidak dikenali.')
  }

  await sendTrack(m, sock, result, `Shazam • sampel ${seconds}s dari detik ${offset}`)
  await react('✅')
}

async function doSearch(m, sock, reply, react, query) {
  if (!query) return reply('Masukkan judul lagu.\n\nContoh: .shazam2 search nina feast')
  await react('🕒')

  const result = await callApi({ action: 'search', q: query, query, text: query })
  const list = Array.isArray(result) ? result : result?.result || []

  if (!list.length) {
    await react('❌')
    return reply(`Tidak ada hasil untuk "${clean(query)}".`)
  }

  const items = list.slice(0, 10)
  const lines = items.map((t, i) => {
    const dur = t.duration_formatted ? ` · ${t.duration_formatted}` : ''
    const year = t.release_date ? ` · ${String(t.release_date).slice(0, 4)}` : ''
    const genre = t.genre ? ` · ${clean(t.genre)}` : ''
    const id = t.shazam_id ? `ID \`${t.shazam_id}\`` : 'ID -'
    return `*${i + 1}. ${show(t.title)}*\n> ${show(t.artist)}\n> ${show(t.album)}${year}${dur}${genre}\n> ${id}`
  })

  const hasId = items.some((t) => t.shazam_id)
  const text = `🔎 *HASIL PENCARIAN* — ${clean(query)}\n\n${lines.join('\n\n')}` +
    (hasId ? `\n\nDetail + lirik: .shazam2 track <id>` : '')
  const footer = `Shazam • ${items.length} dari ${result?.total ?? list.length} hasil`

  const cover = items[0]?.cover
  if (cover) {
    await sock.sendMessage(m.chat, { image: { url: cover }, caption: `${text}\n\n_${footer}_` }, { quoted: m.msg })
  } else {
    await sock.sendMessage(m.chat, { text: `${text}\n\n_${footer}_` }, { quoted: m.msg })
  }
  await react('✅')
}

async function doTrack(m, sock, reply, react, id) {
  if (!/^\d+$/.test(id || '')) return reply('Masukkan ID Shazam (angka).\n\nContoh: .shazam2 track 40333609')
  await react('🕒')

  const result = await callApi({ action: 'track', id, shazam_id: id, track_id: id })
  if (!result) {
    await react('❌')
    return reply('Lagu tidak ditemukan.')
  }
  await sendTrack(m, sock, result, 'Shazam • detail lagu')
  await react('✅')
}

export default {
  platform: 'whatsapp',
  name: 'shazam2',
  alias: ['shz', 'shazamcloud', 'kenallagu'],
  category: 'tools',
  desc: 'Kenali lagu dari audio/video (reply), cari lagu, atau lihat detail + lirik lengkap',
  async run({ m, sock, text, reply, prefix }) {
    const react = (e) => sock.sendMessage(m.chat, { react: { text: e, key: m.key } }).catch(() => {})
    try {
      const parts = clean(text).split(' ').filter(Boolean)
      const sub = (parts[0] || '').toLowerCase()
      const rest = parts.slice(1)

      if (['search', 'cari', 's'].includes(sub)) return await doSearch(m, sock, reply, react, rest.join(' '))
      if (['track', 'detail', 'info'].includes(sub)) return await doTrack(m, sock, reply, react, rest[0])

      const numeric = parts.length > 0 && parts.every((p) => /^\d+$/.test(p))
      if (parts.length && !numeric && !findMedia(m)) return await doSearch(m, sock, reply, react, parts.join(' '))

      return await doRecognize(m, sock, reply, react, parts)
    } catch (e) {
      console.error('[shazam2]', e.message)
      await react('❌')
      await reply(`Gagal memproses: ${e.message}\n\nFormat: ${prefix}shazam2 (reply audio) | ${prefix}shazam2 search <judul> | ${prefix}shazam2 track <id>`)
    }
  }
}
