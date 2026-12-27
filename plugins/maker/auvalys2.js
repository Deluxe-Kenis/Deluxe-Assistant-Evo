import _m123 from '../../lib/toptracks.js'
const { topTracks } = _m123
/*
 * Plugin : auvalys2 — LIVE poster (video) bergaya Spotify (API izzxd auvalys-v2). Poster biasa (gambar) = .auvalys / .auralys
 *
 * CARA PAKAI (paling gampang):
 *   1) Kirim / reply foto atau video, caption:
 *        .auvalys2 lagu1 | lagu2 | lagu3 | lagu4
 *   2) Atau pakai link media:
 *        .auvalys https://link-gambar.jpg | lagu1 | lagu2 | lagu3 | lagu4
 *   3) Tanpa judul lagu -> pakai judul bawaan.
 *   Isian 1-4 boleh judul lagu ATAU cukup nama band/artis.
 *
 * OPSI TAMBAHAN (taruh di mana saja, boleh dilewati):
 *   audio=2      lagu ke berapa yang jadi audio (1-5, default 1)
 *   model=orbit  model tampilan (default orbit)
 *   ratio=9:16   rasio video (default 9:16, bisa 16:9 / 1:1)
 *   durasi=10    durasi detik (default 10, maks 60)
 *
 * Contoh : .auvalys Aku Bukan Jodohnya | Hati Hati di Jalan | Sial | Pamit audio=2 durasi=15
 * Key bisa diganti lewat env AUVALYS_API_KEY (opsional).
 */
import axios from 'axios'
import FormData from 'form-data'

const API_URL = 'https://api.izzxd.my.id/api/maker/auvalys-v2'
const API_KEY = process.env.AUVALYS_API_KEY || Buffer.from('aXp6eGQtZzd2dmV4bQ==', 'base64').toString('utf8')
const DEFAULT_SONGS = ['December', 'just give me a reason', 'gunslinger', 'payphone']
const DEFAULTS = { model: 'orbit', ratio: '9:16', duration: '10', audio: '1' }

const isHttp = (u) => { try { return ['http:', 'https:'].includes(new URL(u).protocol) } catch { return false } }

async function uploadCDN(buffer, ext) {
  const tries = [
    async () => {
      const form = new FormData(); form.append('files[]', buffer, { filename: `auvalys_${Date.now()}.${ext}` })
      const r = await axios.post('https://uguu.se/upload.php', form, { headers: { ...form.getHeaders(), 'User-Agent': 'Mozilla/5.0' }, timeout: 40000 })
      return r.data?.files?.[0]?.url
    },
    async () => {
      const form = new FormData(); form.append('files[]', buffer, { filename: `auvalys_${Date.now()}.${ext}` })
      const r = await axios.post('https://qu.ax/upload.php', form, { headers: { ...form.getHeaders(), referrer: 'https://qu.ax/', 'User-Agent': 'Mozilla/5.0' }, timeout: 40000 })
      return r.data?.files?.[0]?.url
    },
    async () => {
      const form = new FormData(); form.append('file', buffer, { filename: `auvalys_${Date.now()}.${ext}` })
      const r = await axios.post('https://tmpfiles.org/api/v1/upload', form, { headers: form.getHeaders(), timeout: 40000 })
      return r.data?.data?.url?.replace('tmpfiles.org/', 'tmpfiles.org/dl/')
    }
  ]
  for (const t of tries) { try { const u = await t(); if (u) return u } catch (e) { console.warn('[auvalys upload]', e.message) } }
  return null
}

// ambil opsi key=value, sisanya jadi daftar lagu / url
function parseInput(raw) {
  let rest = String(raw || '')
  const opt = { ...DEFAULTS }
  rest = rest.replace(/\b(audio|model|ratio|durasi|duration|dur)\s*=\s*([^\s|]+)/gi, (_, k, v) => {
    k = k.toLowerCase()
    if (k === 'audio') opt.audio = v
    else if (k === 'model') opt.model = v
    else if (k === 'ratio') opt.ratio = v
    else opt.duration = v
    return ' '
  })
  let url = ''
  const hit = rest.match(/https?:\/\/(?!open\.spotify\.com|spotify\.link)[^\s|]+/i) // link Spotify = lagu, bukan media
  if (hit && isHttp(hit[0])) { url = hit[0]; rest = rest.replace(hit[0], ' ') }
  const parts = rest.split('|').map((s) => s.trim()).filter(Boolean)
  const given = parts.slice(0, 5)
  const songs = given.length ? given.slice() : DEFAULT_SONGS.slice() // yang kurang dari 4 diisi lagu teratas artisnya di run()
  opt.audio = String(Math.min(5, Math.max(1, parseInt(opt.audio) || 1)))
  opt.duration = String(Math.min(60, Math.max(3, parseInt(opt.duration) || 10)))
  if (!/^\d{1,2}:\d{1,2}$/.test(opt.ratio)) opt.ratio = DEFAULTS.ratio
  return { url, songs, opt, given: given.length }
}

function findUrl(o, depth = 0) {
  if (!o || depth > 4) return ''
  if (typeof o === 'string') return isHttp(o) ? o : ''
  for (const k of ['url', 'result', 'video', 'download', 'link', 'data', 'output']) {
    const u = findUrl(o[k], depth + 1); if (u) return u
  }
  for (const v of Object.values(o)) { const u = findUrl(v, depth + 1); if (u) return u }
  return ''
}

export default {
  name: 'auvalys2',
  alias: ['auvalysv2', 'orbitcard', 'liveposter'],
  category: 'maker',
  platform: 'whatsapp',
  desc: 'Live poster v2 (video): foto/video + lagu atau nama artis',

  async run({ sock, m, text, reply, react, prefix }) {
    const { url, songs, opt, given } = parseInput(text)
    const q = [m, m.quoted].find((x) => x && ['imageMessage', 'videoMessage'].includes(x.type))

    if (!url && !q) {
      return reply(
`*AUVALYS — Video Kartu Playlist*

Cara pakai:
1) Kirim / reply foto atau video, caption:
${prefix}auvalys2 lagu1 | lagu2 | lagu3 | lagu4

2) Atau pakai link:
${prefix}auvalys2 https://link-gambar.jpg | lagu1 | lagu2 | lagu3 | lagu4

Isi 1-5 boleh judul lagu, link Spotify, atau cukup nama band/artis
(contoh: ${prefix}auvalys2 Hindia | Nadin Amizah | Juicy Luicy | Tulus)
Cukup 1 nama juga bisa, sisanya otomatis diisi lagu teratas artis itu
(contoh: ${prefix}auvalys2 Dewa 19)

Opsi (boleh dilewati):
• audio=2 → audio dari lagu ke-2 (1-4)
• ratio=9:16 → rasio (9:16 / 16:9 / 1:1)
• durasi=10 → detik (maks 60)
• model=orbit

Contoh:
${prefix}auvalys2 Sial | Pamit | Hati Hati di Jalan | Tak Ingin Usai audio=2 durasi=15`)
    }

    let media = url
    await react('⏳')
    try {
      // 1-3 nama saja (mis. cuma nama artis) -> sisa slot diisi lagu teratas artis itu
      if (given > 0 && given < 4) {
        const nm = songs.find((x) => !/^https?:/i.test(x)) // link Spotify tidak bisa dicari di YouTube
        const extra = nm ? await topTracks(nm, 4 - given, songs) : []
        for (const t of extra) songs.push(t)
        while (songs.length < 4) songs.push(songs[songs.length - 1]) // YouTube tak cukup hasil: ulangi nama terakhir
      }
      if (!media) {
        const buf = await q.download?.().catch(() => null)
        if (!buf || !Buffer.isBuffer(buf) || !buf.length) { await react('❌'); return reply('Gagal mengunduh media. Coba kirim ulang.') }
        media = await uploadCDN(buf, q.type === 'videoMessage' ? 'mp4' : 'jpg')
        if (!media) { await react('❌'); return reply('Gagal mengunggah media ke server sementara. Coba lagi sebentar lagi.') }
      }

      await reply(`🎬 Membuat video...\n• Lagu: ${songs.map((s, i) => `${i + 1}. ${s}`).join(' | ')}\n• Audio: lagu ${opt.audio} • ${opt.ratio} • ${opt.duration}s\n_Tunggu sebentar, proses bisa 20-60 detik._`)

      const res = await axios.get(API_URL, {
        params: {
          media, spotify1: songs[0], spotify2: songs[1], spotify3: songs[2], spotify4: songs[3], ...(songs[4] ? { spotify5: songs[4] } : {}),
          audio_song: opt.audio, model: opt.model, ratio: opt.ratio, duration: opt.duration, apikey: API_KEY
        },
        responseType: 'arraybuffer', timeout: 180000, validateStatus: () => true
      })
      const type = String(res.headers['content-type'] || '')
      const buf = Buffer.from(res.data || [])
      const caption = `*AUVALYS*\n${songs.map((s, i) => `${i + 1}. ${s}`).join('\n')}`

      if (/^video\//i.test(type) && buf.length) {
        await sock.sendMessage(m.chat, { video: buf, caption }, { quoted: m.msg })
        return react('✅')
      }
      if (/^image\//i.test(type) && buf.length) {
        await sock.sendMessage(m.chat, { image: buf, caption }, { quoted: m.msg })
        return react('✅')
      }

      let json = {}
      try { json = JSON.parse(buf.toString('utf8')) } catch {}
      const out = findUrl(json)
      if (!out) {
        const msg = json.message || json.msg || json.error?.message || (typeof json.error === 'string' ? json.error : '') || `Respons API tidak dikenali (HTTP ${res.status}).`
        await react('❌')
        return reply(`Gagal membuat video:\n${msg}`)
      }
      await sock.sendMessage(m.chat, { video: { url: out }, caption }, { quoted: m.msg })
      await react('✅')
    } catch (e) {
      console.error('[auvalys]', e.message)
      await react('❌')
      await reply(`Terjadi kesalahan:\n${e.response?.data?.message || e.message}`)
    }
  }
}
