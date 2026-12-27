// .lyricsdev judul lagu | 02:00 - 03:00 — lirik berwaktu (LRCLIB) + audio otomatis -> video lirik kode (render vscodelirik)
// Versi API lama masih ada di .vslirik2
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const module = { exports: {} }
const exports = module.exports
import axios from 'axios'
import dl from '../../lib/download/core.js'
const getVsc = () => {
  const v = list.find((p) => p.name === 'vscodelirik')
  if (!v) throw new Error('Plugin vscodelirik tidak ditemukan.')
  return v
}

const MAX_RANGE_SEC = 415 // batas video vscodelirik 420 detik

const CLOCK = '(?:\\d{1,2}:)?\\d{1,2}:\\d{2}(?:[.,:]\\d{1,3})?'

function parseClock(raw) {
  const m = /^(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?:[.,:](\d{1,3}))?$/.exec(String(raw || '').trim())
  if (!m) return null
  const h = m[1] !== undefined ? Number(m[1]) : 0
  const mi = Number(m[2]), s = Number(m[3])
  if (s >= 60) return null
  const frac = m[4] ? Number(m[4]) / Math.pow(10, m[4].length) : 0
  return h * 3600 + mi * 60 + s + frac
}
function fmt(sec) {
  const mm = Math.floor(sec / 60), ss = sec - mm * 60
  return `${String(mm).padStart(2, '0')}:${ss.toFixed(2).padStart(5, '0')}`
}
const norm = (s) => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '')

// "judul | 02:00 - 03:00 --theme dracula"
function parseInput(raw) {
  let s = String(raw || '').trim()
  const flags = (s.match(/--(?:theme|gaya)\s+\S+/gi) || []).join(' ')
  s = s.replace(/--(?:theme|gaya)\s+\S+/gi, '').trim()
  const i = s.lastIndexOf('|')
  if (i < 0) return s ? { judul: s.replace(/\s+/g, ' '), full: true, start: 0, end: 0, flags } : null
  const judul = s.slice(0, i).replace(/\s+/g, ' ').trim()
  const rg = s.slice(i + 1).trim().match(new RegExp(`^(${CLOCK})\\s*(?:[-–~]+|sampai|s/d|to)\\s*(${CLOCK})$`, 'i'))
  if (!judul || !rg) return null
  const start = parseClock(rg[1]), end = parseClock(rg[2])
  if (start === null || end === null) return null
  return { judul, start, end, flags }
}

// LRC -> [{ time, text }]
function parseLrc(lrc) {
  const out = []
  for (const row of String(lrc || '').split(/\r?\n/)) {
    const tags = [...row.matchAll(/\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g)]
    if (!tags.length) continue
    const text = row.replace(/\[[^\]]*\]/g, ' ').replace(/<[^>]*>/g, ' ').replace(/[|;]/g, ' ').replace(/\s+/g, ' ').trim()
    if (!text) continue
    for (const t of tags) out.push({ time: Number(t[1]) * 60 + Number(t[2]) + (t[3] ? Number('0.' + t[3]) : 0), text })
  }
  return out.sort((a, b) => a.time - b.time)
}

// cari lirik bertimestamp di LRCLIB, pilih yang paling cocok
async function cariLirik(judul, end) {
  const queries = [judul, judul.replace(/[^\p{L}\p{N}\s]+/gu, ' ').replace(/\s+/g, ' ').trim()]
  const seen = new Set()
  for (const q of queries) {
    if (!q || seen.has(q)) continue
    seen.add(q)
    let list = []
    try {
      const { data } = await axios.get('https://lrclib.net/api/search', { params: { q }, timeout: 20000, headers: { 'User-Agent': 'Haimiya MD lyricsdev' } })
      list = Array.isArray(data) ? data : []
    } catch (e) { console.log('[lyricsdev] lrclib gagal:', e.message) }
    const synced = list.filter((x) => x?.syncedLyrics && !x.instrumental)
    if (!synced.length) continue
    const nq = norm(judul)
    const score = (x) => {
      const nt = norm(x.trackName)
      return (nt === nq ? 4 : nt && nq.includes(nt) ? 3 : nt && nt.includes(nq) ? 2 : 0) + (x.duration && x.duration >= end - 3 ? 1 : 0)
    }
    synced.sort((a, b) => score(b) - score(a))
    const best = synced[0]
    const lines = parseLrc(best.syncedLyrics)
    if (lines.length) return { title: best.trackName || judul, artist: best.artistName || '', duration: best.duration || 0, lines }
  }
  return null
}

// audio lagu (sama seperti vscodelirik: NexaDev -> YouTube)
async function ambilAudioLagu(query, durasi = 0) {
  const unduh = async (link) => {
    const a = await axios.get(link, { responseType: 'arraybuffer', timeout: 90000, headers: { 'User-Agent': dl.UA } })
    const buf = Buffer.from(a.data)
    return buf.length > 20000 ? buf : null
  }
  try {
    const { data } = await axios.get('https://api.nexadev.my.id/api/spotifyplay', { params: { q: query }, timeout: 45000 })
    if (data?.status && data?.data?.mp3_url) { const b = await unduh(data.data.mp3_url); if (b) return b }
  } catch (e) { console.log('[lyricsdev] nexadev gagal:', e.message) }
  const yts = require('yt-search')
  const hasil = (await yts(query)).videos || []
  try { return await require('../../lib/lagu-audio').audioDariVideos(hasil, durasi) } catch (e) {
    throw new Error(`Gagal mengunduh audio lagu.\n${e.message}\n\nSolusi: reply file audio/VN lagunya lalu kirim ulang perintahnya.`)
  }
}

module.exports = {
  name: 'lyricsdev',
  alias: ['lirikdev', 'ldev'],
  category: 'lirik',
  desc: 'Video lirik kode otomatis: lirik + audio dicari sendiri, tinggal tulis judul & rentang waktu',
  platform: 'whatsapp',

  async run({ sock, m, text, prefix, command, reply }) {
    const cmd = command || 'lyricsdev'
    const rawBody = String(m.text || '').trim()
    const afterCmd = rawBody.slice(prefix.length).trim().replace(/^\S+/, '').trim()
    const rawInput = afterCmd || String(text || '').trim()
    const bantuan = `💻 *LYRICS DEV (lirik otomatis)*\n\nLagu full:\n${prefix}${cmd} judul lagu\n\nPotongan:\n${prefix}${cmd} judul lagu | mulai - sampai\n\nContoh:\n${prefix}${cmd} Merry Christmas, Please Don't Call | 02:00 - 03:00\n\n✅ Lirik bertimestamp dicari otomatis\n✅ Audio dicari & dipotong sesuai rentang\n✅ Maks ${MAX_RANGE_SEC} detik\n\nOpsi tambahan: --theme dark|onedark|dracula, --gaya code|say|raw\nTips: kalau lagu salah, tulis judul + artis.`
    if (!rawInput || /^(help|tutor|tutorial|cara|panduan|\?)$/i.test(rawInput)) return reply(bantuan)

    const p = parseInput(rawInput)
    if (!p) return reply(`❌ Format salah. Pakai tanda | lalu rentang waktu.\n\n${bantuan}`)
    if (!p.full && p.end <= p.start) return reply('❌ Waktu "sampai" harus lebih besar dari "mulai".')
    if (p.end - p.start > MAX_RANGE_SEC) return reply(`❌ Rentang ${Math.round(p.end - p.start)} detik, maksimal ${MAX_RANGE_SEC} detik.`)

    await dl.react(sock, m, '🔎')
    let hasil
    try { hasil = await cariLirik(p.judul, p.end) } catch (e) { hasil = null }
    if (!hasil) {
      await dl.react(sock, m, '❌')
      return reply(`❌ Lirik bertimestamp untuk "${p.judul}" tidak ditemukan.\nCoba tulis judul + nama artis.`)
    }
    if (p.full) {
      p.end = Math.min(MAX_RANGE_SEC, hasil.duration || hasil.lines[hasil.lines.length - 1].time + 8)
      await reply(`🎬 ${hasil.title} — lagu full (${fmt(p.end).slice(0, 5)}). Lagi dirender, tunggu ya...`)
    }
    const baris = hasil.lines.filter((l) => l.time >= p.start - 0.25 && l.time < p.end).slice(0, 200)
    if (!baris.length) {
      await dl.react(sock, m, '❌')
      const awal = hasil.lines[0].time, akhir = hasil.lines[hasil.lines.length - 1].time
      return reply(`❌ Tidak ada lirik di rentang ${fmt(p.start).slice(0, 5)} - ${fmt(p.end).slice(0, 5)}.\nLirik "${hasil.title}" tersedia dari ${fmt(awal).slice(0, 5)} sampai ${fmt(akhir).slice(0, 5)}.`)
    }

    // susun input mode pro (timestamp waktu lagu asli) untuk vscodelirik
    const judulVideo = String(hasil.title).replace(/\|/g, ' ').slice(0, 42)
    const input = `${p.flags} --mulai ${fmt(p.start)} --sampai ${fmt(p.end)} ${judulVideo} |\n${baris.map((l) => `[${fmt(l.time)}] ${l.text}`).join('\n')}`.trim()

    // audio: pakai audio yang di-reply user kalau ada, kalau tidak cari otomatis
    const q = m.quoted
    const userAudio = q?.message && ['audioMessage', 'videoMessage'].includes(q.type)
    const m2 = Object.create(m)
    Object.defineProperty(m2, 'text', { value: `${prefix}vscodelirik ${input}`, configurable: true })
    if (!userAudio) {
      let buf
      try { buf = await ambilAudioLagu(`${hasil.title} ${hasil.artist}`.trim(), p.full ? hasil.duration : 0) } catch (e) {
        await dl.react(sock, m, '❌')
        return reply(`❌ ${e.message || e}`)
      }
      Object.defineProperty(m2, 'quoted', { value: { message: true, type: 'audioMessage', text: '', download: async () => buf }, configurable: true })
    }
    return getVsc().run({ sock, m: m2, text: '', prefix, command: 'vscodelirik', reply })
  }
}

// dipakai juga oleh .vslirik4
module.exports.cariLirik = cariLirik
module.exports.ambilAudioLagu = ambilAudioLagu

const _exports = module.exports
export default _exports
export { _exports as 'module.exports' }
