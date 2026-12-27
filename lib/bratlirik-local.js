// Bratlirik lokal: lirik LRC berwaktu (lrclib) + audio asli -> video brat yang sinkron dengan lagu.
// Output berupa mp4 (video + audio) yang lalu dikirim lewat sendBratAudioSticker.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import fs from 'fs'
import fsp from 'fs/promises'
import os from 'os'
import path from 'path'
import crypto from 'crypto'
import axios from 'axios'
import _m7 from 'child_process'
const { execFile } = _m7
const execFileAsync = require('util').promisify(execFile)
const { resolveBin } = require('./hm/ffm')
const play2 = require('./play2html')

const SIZE = 512            // resolusi render (nanti diperkecil jadi stiker)
const FPS = 10
const DEFAULT_CLIP = 20     // detik
const MAX_CLIP = 40
const MAX_AUDIO_BYTES = 50 * 1024 * 1024
const YT = /(?:youtu\.be\/|youtube\.com\/(?:watch\?.*v=|shorts\/|live\/))([\w-]{11})/i

const THEMES = {
  white:  { bg: '#ffffff', fg: '#000000' },
  green:  { bg: '#8ace00', fg: '#000000' },
  black:  { bg: '#000000', fg: '#ffffff' },
  blue:   { bg: '#2f6bff', fg: '#ffffff' },
  pink:   { bg: '#ff8fc7', fg: '#000000' },
  red:    { bg: '#e8112d', fg: '#ffffff' },
  yellow: { bg: '#ffe600', fg: '#000000' },
  purple: { bg: '#8b5cf6', fg: '#ffffff' }
}

// ---------------------------------------------------------------- lirik
async function lrclibGet(params) {
  try {
    const { data } = await axios.get('https://lrclib.net/api/get', { params, timeout: 10000, headers: { 'User-Agent': 'Haimiya MD-BratLirik/1.0' } })
    return data?.syncedLyrics ? data : null
  } catch { return null }
}
async function lrclibSearch(q) {
  try {
    const { data } = await axios.get('https://lrclib.net/api/search', { params: { q }, timeout: 12000, headers: { 'User-Agent': 'Haimiya MD-BratLirik/1.0' } })
    return (Array.isArray(data) ? data : []).find((i) => typeof i?.syncedLyrics === 'string' && i.syncedLyrics.trim()) || null
  } catch { return null }
}

// Cari lirik berwaktu. Coba beberapa tebakan judul/artis, lalu pencarian bebas.
async function findSyncedLyrics(query, ytTitle, ytArtist) {
  const clean = (s) => play2.cleanTitle(s).replace(/\s*[\(\[][^\)\]]*[\)\]]\s*/g, ' ').replace(/\s+/g, ' ').trim()
  const artist = String(ytArtist || '').replace(/\s*-\s*Topic$/i, '').replace(/VEVO$/i, '').trim()
  const t = clean(ytTitle)
  const guesses = []
  const dash = t.split(/\s[-–—]\s/)
  if (dash.length >= 2) {
    guesses.push({ track_name: dash.slice(1).join(' - '), artist_name: dash[0] })
    guesses.push({ track_name: dash[0], artist_name: dash.slice(1).join(' - ') })
  }
  if (artist) guesses.push({ track_name: t, artist_name: artist })
  for (const g of guesses) {
    const r = await lrclibGet(g)
    if (r) return r
  }
  const qs = [...new Set([query, `${artist} ${t}`.trim(), t, dash.length >= 2 ? dash.join(' ') : ''].filter(Boolean))]
  for (const q of qs) {
    const r = await lrclibSearch(q)
    if (r) return r
  }
  return null
}

// ---------------------------------------------------------------- timeline
// Hasil: [{ t, dur, text }] — t relatif ke awal klip. Kata muncul bertahap sesuai porsi baris.
function buildTimeline(lrcLines, start, clip) {
  const end = start + clip
  const lines = lrcLines.filter((l) => l.t < end)
  const segs = []
  const push = (t, text, full = '') => {
    const tt = Math.round(t * FPS) / FPS
    const last = segs[segs.length - 1]
    if (last && last.text === text) return
    if (last && tt <= last.t) { last.text = text; last.full = full; return } // beberapa kata di frame yang sama
    segs.push({ t: tt, text, full })
  }
  push(0, '')
  for (let i = 0; i < lines.length; i++) {
    const L = lines[i]
    const lineStart = L.t - start
    const nextT = (lines[i + 1]?.t ?? end + 5) - start
    const lineEnd = Math.min(nextT, clip)
    if (lineEnd <= 0) continue
    const text = String(L.x || '').replace(/\s+/g, ' ').trim()
    if (!text || text === '...') { push(Math.max(0, lineStart), ''); continue }
    const words = text.split(' ')
    const total = words.join('').length || 1
    // kata terakhir sudah tampil sebelum baris berakhir; baris panjang tidak digeser sampai ujung
    const reveal = Math.max(0.3, Math.min(Math.min(nextT, lineStart + 6) - lineStart, (lineEnd - lineStart)) * 0.8)
    let acc = 0
    for (let w = 0; w < words.length; w++) {
      const at = Math.max(0, lineStart) + (acc / total) * reveal
      push(at, words.slice(0, w + 1).join(' '), text)
      acc += words[w].length
    }
    // baris dibiarkan tampil sampai baris berikutnya; jika jeda panjang (>5 dtk) kosongkan
    if (nextT - lineStart > 5 && lineStart + 5 < clip) push(lineStart + 5, '')
  }
  // hitung durasi tiap segmen
  for (let i = 0; i < segs.length; i++) segs[i].dur = (segs[i + 1]?.t ?? clip) - segs[i].t
  return segs.filter((s) => s.dur > 0.001)
}

// ---------------------------------------------------------------- render
let canvasLib = null
let fontsReady = false
function loadCanvas() {
  if (!canvasLib) canvasLib = require('@napi-rs/canvas')
  if (!fontsReady) {
    const f = path.join(__dirname, '..', 'assets', 'fonts', 'Inter-Medium.ttf')
    try { if (fs.existsSync(f)) canvasLib.GlobalFonts.registerFromPath(f, 'BratInter') } catch {}
    fontsReady = true
  }
  return canvasLib
}

// Susun kata ke baris (word-wrap). Mengembalikan array baris berisi indeks kata.
function wrap(ctx, words, maxW) {
  const rows = []
  let cur = []
  for (let i = 0; i < words.length; i++) {
    const test = cur.concat(i).map((k) => words[k]).join(' ')
    if (cur.length && ctx.measureText(test).width > maxW) { rows.push(cur); cur = [i] } else cur.push(i)
  }
  if (cur.length) rows.push(cur)
  return rows
}

// Layout dihitung dari teks penuh satu baris lirik, jadi ukuran huruf tetap saat kata muncul satu per satu.
function layoutFor(ctx, fullText) {
  const pad = Math.round(SIZE * 0.07)
  const maxW = SIZE - pad * 2
  const maxH = SIZE - pad * 2
  const words = fullText.split(' ')
  let size = 150
  let rows
  for (; size >= 22; size -= 2) {
    ctx.font = `${size}px BratInter, Inter, Arial, sans-serif`
    rows = wrap(ctx, words, maxW)
    // satu kata tidak boleh lebih lebar dari area
    if (words.some((w) => ctx.measureText(w).width > maxW)) continue
    if (rows.length * size * 1.08 <= maxH) break
  }
  ctx.font = `${size}px BratInter, Inter, Arial, sans-serif`
  const place = [] // posisi tiap kata
  rows.forEach((row, ri) => {
    const widths = row.map((k) => ctx.measureText(words[k]).width)
    const sum = widths.reduce((a, b) => a + b, 0)
    const last = ri === rows.length - 1
    const gap = row.length > 1 && !last ? (maxW - sum) / (row.length - 1) : ctx.measureText(' ').width
    let x = pad
    row.forEach((k, ci) => { place[k] = { x, y: pad + ri * size * 1.08 + size * 0.82 }; x += widths[ci] + gap })
  })
  return { size, place, words }
}

function renderFrame(visibleText, fullText, theme, layoutCache) {
  const { createCanvas } = loadCanvas()
  const cv = createCanvas(SIZE, SIZE)
  const ctx = cv.getContext('2d')
  ctx.fillStyle = theme.bg
  ctx.fillRect(0, 0, SIZE, SIZE)
  if (!visibleText) return cv.toBuffer('image/png')
  let lay = layoutCache.get(fullText)
  if (!lay) { lay = layoutFor(ctx, fullText); layoutCache.set(fullText, lay) }
  const n = visibleText.split(' ').length
  // teks digambar ke kanvas sendiri supaya blur khas brat tidak menyentuh latar
  const tx = createCanvas(SIZE, SIZE)
  const tctx = tx.getContext('2d')
  tctx.font = `${lay.size}px BratInter, Inter, Arial, sans-serif`
  tctx.fillStyle = theme.fg
  for (let i = 0; i < n && i < lay.words.length; i++) tctx.fillText(lay.words[i], lay.place[i].x, lay.place[i].y)
  try { ctx.filter = 'blur(1.6px)' } catch {}
  ctx.drawImage(tx, 0, 0)
  return cv.toBuffer('image/png')
}

// ---------------------------------------------------------------- audio
async function fetchBuf(url, timeout = 90000) {
  const r = await fetch(url, { signal: AbortSignal.timeout(timeout), headers: { 'User-Agent': 'Mozilla/5.0' } })
  if (!r.ok) throw new Error('HTTP ' + r.status)
  if (Number(r.headers.get('content-length') || 0) > MAX_AUDIO_BYTES) throw new Error('File audio terlalu besar')
  const buf = Buffer.from(await r.arrayBuffer())
  if (buf.length < 1000 || buf.length > MAX_AUDIO_BYTES) throw new Error('Audio tidak valid')
  return buf
}
async function getAudio(url) {
  const dl = require('./download/core')
  try { return await fetchBuf(await dl.ytApi(url, true)) } catch (e) {
    console.warn('[bratlirik] ytApi gagal:', e.message)
    try { return await fetchBuf((await dl.savetube(url, { audio: true })).url) } catch (e2) {
      console.warn('[bratlirik] savetube gagal:', e2.message)
      return require('./lagu-audio').audioDariYoutube(url)
    }
  }
}

// ---------------------------------------------------------------- utama
function parseStart(v) {
  if (v == null || v === '') return null
  const s = String(v).trim()
  const m = s.match(/^(\d+):(\d{1,2})$/)
  if (m) return Number(m[1]) * 60 + Number(m[2])
  const n = Number(s.replace(',', '.'))
  return Number.isFinite(n) && n >= 0 ? n : null
}

/**
 * @param {string} query  judul lagu / link YouTube
 * @param {{theme?:string,start?:string|number,clip?:number}} opt
 * @returns {Promise<{video:Buffer,title:string,artist:string,start:number,clip:number}>}
 */
async function makeBratLirikVideo(query, opt = {}) {
  const yts = require('yt-search')
  const theme = THEMES[String(opt.theme || 'white').toLowerCase()] || THEMES.white
  const clip = Math.min(Math.max(Number(opt.clip) || DEFAULT_CLIP, 5), MAX_CLIP)

  const vid = query.match(YT)?.[1]
  const video = vid ? await yts({ videoId: vid }) : (await yts(query)).videos?.[0]
  if (!video) throw new Error('Lagu tidak ditemukan.')
  const url = video.url || `https://www.youtube.com/watch?v=${video.videoId}`
  const ytTitle = video.title || query
  const ytArtist = video.author?.name || ''

  const rec = await findSyncedLyrics(vid ? ytTitle : query, ytTitle, ytArtist)
  if (!rec) throw new Error('Lirik berwaktu (synced) untuk lagu ini tidak ditemukan.')
  const lrc = play2.parseLrc(rec.syncedLyrics).filter((l) => l.x && l.x !== '...')
  if (lrc.length < 2) throw new Error('Lirik berwaktu terlalu sedikit.')

  // awal klip: dari yang diminta user, kalau tidak ada mulai dari baris lirik pertama
  let start = parseStart(opt.start)
  if (start == null) start = Math.max(0, lrc[0].t - 0.3)
  const first = lrc.find((l) => l.t >= start - 0.05)
  if (!first) throw new Error('Tidak ada lirik setelah detik yang diminta.')

  const total = Number(video.seconds || video.duration?.seconds) || rec.duration || 0
  const segs = buildTimeline(play2.parseLrc(rec.syncedLyrics), start, clip)
  if (!segs.some((s) => s.text)) throw new Error('Tidak ada lirik pada rentang waktu itu.')

  const audio = await getAudio(url)

  const dir = await fsp.mkdtemp(path.join(os.tmpdir(), 'bratlirik_'))
  try {
    // baris lirik penuh untuk setiap segmen (supaya layout stabil)
    const cache = new Map()
    const list = []
    for (let i = 0; i < segs.length; i++) {
      const png = path.join(dir, `f${String(i).padStart(4, '0')}.png`)
      await fsp.writeFile(png, renderFrame(segs[i].text, segs[i].full || segs[i].text, theme, cache))
      list.push(`file '${png.replace(/'/g, "'\\''")}'`, `duration ${segs[i].dur.toFixed(3)}`)
    }
    // concat demuxer: file terakhir harus diulang agar durasinya terpakai
    list.push(`file '${path.join(dir, `f${String(segs.length - 1).padStart(4, '0')}.png`).replace(/'/g, "'\\''")}'`)
    const listFile = path.join(dir, 'list.txt')
    await fsp.writeFile(listFile, list.join('\n'))
    const audioFile = path.join(dir, 'audio.src')
    await fsp.writeFile(audioFile, audio)
    const out = path.join(dir, 'out.mp4')
    await execFileAsync(resolveBin('ffmpeg'), [
      '-y',
      '-f', 'concat', '-safe', '0', '-i', listFile,
      '-ss', start.toFixed(3), '-t', String(clip), '-i', audioFile,
      '-map', '0:v', '-map', '1:a',
      '-vf', `fps=${FPS},format=yuv420p`,
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '24',
      '-c:a', 'aac', '-b:a', '96k',
      '-t', String(clip),
      out
    ], { timeout: 180000 })
    const buf = await fsp.readFile(out)
    if (buf.length < 1000) throw new Error('Video hasil kosong.')
    return { video: buf, title: rec.trackName || ytTitle, artist: rec.artistName || ytArtist, start, clip, total }
  } finally {
    await fsp.rm(dir, { recursive: true, force: true }).catch(() => {})
  }
}

const _exports = { makeBratLirikVideo, buildTimeline, THEMES }

export default _exports
export { _exports as 'module.exports' }
