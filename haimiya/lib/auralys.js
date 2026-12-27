// cr: haimiya md saca
// lib/auralys.js — logika fitur .auralys (kartu 4 lagu Spotify + foto, lewat API izzxd /api/maker/auralys)
//
// Dibuat supaya gampang dipakai:
//   • lagu boleh JUDUL (dicari otomatis di Spotify) atau LINK Spotify, campur juga boleh
//   • cukup 1 judul → 4 lagu teratas hasil pencarian dipakai
//   • foto boleh: dikirim/di-reply, link gambar, atau otomatis foto profil / cover lagu pertama
//   • rasio (mis. 9:16) dan versi (mis. v=orbit) opsional
'use strict'

const ENDPOINT = '/api/maker/auralys'
const SPOTIFY_URL = /https?:\/\/(?:open\.spotify\.com\/(?:intl-[a-z]+\/)?track\/[A-Za-z0-9]+[^\s|]*|spotify\.link\/[A-Za-z0-9]+[^\s|]*)/gi
const ANY_URL = /https?:\/\/[^\s|]+/gi

function guide(p = '.', cmd = 'auralys') {
  return [
    '🎧 *AURALYS* — kartu 4 lagu Spotify + fotomu',
    '',
    '*Paling gampang:*',
    `Kirim foto + caption  ${p}${cmd} dewa 19`,
    '→ otomatis ambil 4 lagu teratas dari pencarian.',
    '',
    '*Pilih 4 lagu sendiri (pisah pakai |):*',
    `${p}${cmd} lagu 1 | lagu 2 | lagu 3 | lagu 4`,
    'Boleh judul, boleh link Spotify.',
    '',
    '*Tanpa foto?* Otomatis pakai foto profilmu (atau cover lagu pertama).',
    '*Punya link foto?* Tempel saja link gambarnya di perintah.',
    '',
    '*Opsi (boleh di mana saja):*',
    '• rasio: 9:16 (default) · 1:1 · 16:9 · 4:5',
    '• versi: v=orbit (default)',
    '',
    `Contoh: ${p}${cmd} 1:1 tulus | juicy luicy | hindia | nadin amizah`
  ].join('\n')
}

// ── baca perintah ──────────────────────────────────────────────────────────
function parseInput(text) {
  let t = String(text || '').replace(/\r/g, '')
  let ratio = '9:16'
  let version = 'orbit'

  t = t.replace(/(?:^|\s)(?:v|ver|version)\s*[=:]\s*([a-z0-9_-]{2,20})(?=\s|$)/i, (_, v) => { version = v.toLowerCase(); return ' ' })
  t = t.replace(/(?:^|\s)(?:ratio\s*[=:]\s*)?(\d{1,2}):(\d{1,2})(?=\s|$)/i, (_, a, b) => {
    if (Number(a) > 0 && Number(b) > 0) ratio = `${Number(a)}:${Number(b)}`
    return ' '
  })

  // link gambar = URL apa saja yang BUKAN link Spotify
  let imageUrl = ''
  t = t.replace(ANY_URL, (u) => {
    if (new RegExp(SPOTIFY_URL.source, 'i').test(u)) return u
    if (!imageUrl) imageUrl = u
    return ' '
  })

  const items = []
  for (const part of t.split(/[|\n]+/)) {
    const links = part.match(SPOTIFY_URL)
    if (links) {
      for (const l of links) items.push({ type: 'link', url: l.trim() })
      continue
    }
    const q = part.replace(/\s+/g, ' ').trim()
    if (q) items.push({ type: 'title', q })
  }
  return { items: items.slice(0, 8), ratio, version, imageUrl }
}

// ── cari lagu ──────────────────────────────────────────────────────────────
async function searchSpotify(q) {
  const axios = require('axios')
  const res = await axios.get('https://api.nexray.eu.cc/search/spotify', { params: { q }, timeout: 25000, validateStatus: () => true })
  const d = res.data
  if (!d || !d.status || !Array.isArray(d.result)) return []
  return d.result
    .filter((x) => x && x.url)
    .map((x) => ({ title: String(x.title || ''), artist: String(x.artist || ''), url: String(x.url), thumbnail: String(x.thumbnail || '') }))
}

// ubah input jadi tepat 4 lagu
async function resolveTracks(items, search = searchSpotify) {
  const tracks = []
  const seen = new Set()
  const pool = []
  let firstThumb = ''
  const push = (t) => {
    if (!t || !t.url || seen.has(t.url)) return false
    seen.add(t.url)
    tracks.push(t)
    return true
  }

  for (const it of items) {
    if (tracks.length >= 4) break
    if (it.type === 'link') {
      push({ url: it.url, title: '', artist: '', thumbnail: '' })
      continue
    }
    const r = await search(it.q)
    if (!r.length) throw new Error(`Lagu "${it.q}" tidak ketemu di Spotify. Coba judul yang lebih lengkap, atau tempel link Spotify-nya.`)
    const pick = r.find((x) => !seen.has(x.url)) || r[0]
    push(pick)
    if (!firstThumb && pick.thumbnail) firstThumb = pick.thumbnail
    for (const x of r) if (x !== pick) pool.push(x)
  }
  for (const x of pool) if (tracks.length < 4) push(x)

  if (tracks.length < 4) {
    throw new Error(`Butuh 4 lagu, baru dapat ${tracks.length}. Tulis 4 lagu dipisah tanda |, atau cukup 1 judul/nama artis supaya 4 lagu teratasnya diambil otomatis.`)
  }
  return { tracks: tracks.slice(0, 4), firstThumb }
}

// ── panggil API ────────────────────────────────────────────────────────────
// mode 'link'  → spotify1..4 = link lagu (utama)
// mode 'title' → spotify1..4 = "Judul - Artis" (cadangan kalau API menolak link)
function buildParams({ image, tracks, version, ratio, mode = 'link' }) {
  const p = { image, version, ratio }
  tracks.forEach((t, i) => { p[`spotify${i + 1}`] = mode === 'title' ? `${t.title} - ${t.artist}`.replace(/\s+-\s*$/, '') : t.url })
  return p
}

const looksMp4 = (b) => b && b.length > 12 && b.slice(4, 8).toString('latin1') === 'ftyp'

async function render(izzxd, params) {
  const r = await izzxd.call(ENDPOINT, params, 180000)
  const ct = String(r.contentType || '')
  if (/^(image|video)\//.test(ct)) return { kind: ct.startsWith('video') ? 'video' : 'image', buffer: r.buffer }
  if (r.url) {
    const buf = await izzxd.download(r.url)
    return { kind: looksMp4(buf) ? 'video' : 'image', buffer: buf }
  }
  throw new Error('API tidak mengembalikan gambar: ' + izzxd.toText(r.json || 'respon kosong'))
}

// coba pakai link dulu; kalau API menolak dan semua lagu punya judul, coba lagi pakai teks "Judul - Artis"
async function generate(izzxd, { image, tracks, version, ratio }) {
  try {
    return await render(izzxd, buildParams({ image, tracks, version, ratio, mode: 'link' }))
  } catch (e1) {
    if (!tracks.every((t) => t.title)) throw e1
    try {
      return await render(izzxd, buildParams({ image, tracks, version, ratio, mode: 'title' }))
    } catch {
      throw e1
    }
  }
}

function caption({ tracks, version, ratio }) {
  const lines = tracks.map((t, i) => {
    const name = t.title ? `${t.title}${t.artist ? ' — ' + t.artist : ''}` : t.url.replace(/^https?:\/\//, '').slice(0, 48)
    return `${i + 1}. ${name}`
  })
  return `🎧 *AURALYS* · ${version} · ${ratio}\n\n${lines.join('\n')}`
}

module.exports = { guide, parseInput, searchSpotify, resolveTracks, buildParams, render, generate, caption, ENDPOINT }
