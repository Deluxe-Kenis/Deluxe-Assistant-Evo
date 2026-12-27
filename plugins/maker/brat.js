/*
 * Plugin : brat — stiker teks gaya brat, GAMBAR DIAM (bukan video).
 *          Render lokal lewat @napi-rs/canvas, tanpa ffmpeg — ringan & cepat.
 * Pakai  : .brat <teks>  (atau reply pesan teks)
 *          .brat -hijau -blur=1 teks   -> flag warna + blur, bisa digabung
 * Sumber : diambil dari reze-md__7_.zip (plugins/maker/brat.js), dirapikan
 *          agar tidak bergantung pada lib/config milik proyek asal —
 *          nama bot/owner sekarang diambil dari global.botName/global.ownerName
 *          kalau ada, kalau tidak pakai default.
 * Ketergantungan: @napi-rs/canvas, sharp  (npm i @napi-rs/canvas sharp)
 */
import _m124 from '@napi-rs/canvas'
const { createCanvas, loadImage, GlobalFonts } = _m124
import fs from 'fs'
import path from 'path'
import os from 'os'
import sharp from 'sharp'

const CACHE = path.join(os.tmpdir(), 'brat-cache') // dipakai bareng dengan bratvid.js kalau dua-duanya dipasang
const EMOJI_DIR = path.join(CACHE, 'emoji-cache')
const FONT = path.join(CACHE, 'impact.ttf')
const FONT_URL = 'https://cdn.jsdelivr.net/gh/Napoleon-Fibonacci/assets@main/font/impact.ttf'
const EMOJI_URL = process.env.EMOJI_URL || 'https://cdn.jsdelivr.net/npm/emoji-datasource-apple@16.0.0/img/apple/64/{code}.png'

const THEMES = {
  black: ['#000000', '#ffffff'], white: ['#ffffff', '#000000'], green: ['#8ace00', '#000000'],
  pink: ['#ffb6d9', '#000000'], blue: ['#87ceeb', '#000000'], sky: ['#87ceeb', '#000000'],
  cyan: ['#7fdbff', '#000000'], red: ['#ff5252', '#ffffff'], maroon: ['#800000', '#ffffff'],
  orange: ['#ffa500', '#000000'], yellow: ['#ffe66d', '#000000'], purple: ['#b19cd9', '#000000'],
  violet: ['#8a2be2', '#ffffff'], lavender: ['#e6e6fa', '#000000'], mint: ['#a8e6cf', '#000000'],
  teal: ['#008080', '#ffffff'], navy: ['#001f3f', '#ffffff'], olive: ['#808000', '#ffffff'],
  gray: ['#cccccc', '#000000'], grey: ['#cccccc', '#000000'], brown: ['#8b6f47', '#ffffff'],
  peach: ['#ffdab9', '#000000'], coral: ['#ff7f50', '#000000'],
  hitam: ['#000000', '#ffffff'], putih: ['#ffffff', '#000000'], hijau: ['#8ace00', '#000000']
}
const FLAGS = new RegExp(`-{1,2}(${Object.keys(THEMES).join('|')}|blur=\\d)\\b`, 'gi')
const MAX_TEXT = 200
const SIZE = 1000, PAD = 70, BOX = 860, WIDTH = 780, GAP = 15

async function download(url, file) {
  const res = await fetch(url, { signal: AbortSignal.timeout(20000) })
  if (!res.ok) throw new Error(`${res.status} ${url}`)
  fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()))
}

async function emojiImage(emoji) {
  fs.mkdirSync(EMOJI_DIR, { recursive: true })
  const code = Array.from(emoji, (c) => c.codePointAt(0).toString(16).padStart(4, '0')).join('-')
  for (const name of new Set([code, code.replaceAll('-fe0f', '')])) {
    const file = path.join(EMOJI_DIR, `${name}.png`)
    try {
      if (!fs.existsSync(file)) await download(EMOJI_URL.replace('{code}', name), file)
      return await loadImage(file)
    } catch {}
  }
  return null
}

function runs(word) {
  const out = []
  for (const { segment } of new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(word)) {
    const em = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20E3/u.test(segment)
    const last = out[out.length - 1]
    if (em || !last || last.em) out.push({ s: segment, em })
    else last.s += segment
  }
  return out
}

function layout(ctx, text) {
  const words = text.split(' ').map(runs)
  const widths = (fs_) => words.map((w) => {
    ctx.font = `${fs_}px Impact`
    return w.reduce((n, r) => n + (r.em ? fs_ : ctx.measureText(r.s).width), 0)
  })
  const space = (fs_) => { ctx.font = `${fs_}px Impact`; return ctx.measureText(' ').width }
  const wrap = (list, fs_) => {
    const sp = space(fs_), lines = [[]]
    let used = 0
    list.forEach((width, i) => {
      const line = lines[lines.length - 1]
      if (line.length && used + sp + width > WIDTH) { lines.push([i]); used = width }
      else { used = line.length ? used + sp + width : width; line.push(i) }
    })
    return lines
  }

  let lo = 10, hi = 700, size = 10
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    const w = widths(mid)
    if (Math.max(...w) <= WIDTH && wrap(w, mid).length * (mid + GAP) - GAP <= WIDTH) { size = mid; lo = mid + 1 }
    else hi = mid - 1
  }

  const w = widths(size), lines = wrap(w, size), sp = space(size), placed = []
  let y = PAD + (BOX - (lines.length * (size + GAP) - GAP)) / 2
  lines.forEach((line, i) => {
    const gap = i < lines.length - 1 && line.length > 1 ? (WIDTH - line.reduce((n, k) => n + w[k], 0)) / (line.length - 1) : sp
    let x = 110
    for (const k of line) { placed.push({ runs: words[k], w: w[k], x, y }); x += w[k] + gap }
    y += size + GAP
  })
  return { size, words: placed }
}

function drawStill({ size, words }, emojis, theme, blur) {
  const [bg, fg] = THEMES[theme] || THEMES.white
  const canvas = createCanvas(SIZE, SIZE)
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, SIZE, SIZE)
  ctx.beginPath()
  ctx.rect(PAD, PAD, BOX, BOX)
  ctx.clip()
  ctx.fillStyle = fg
  ctx.font = `${size}px Impact`
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  if (blur > 0) ctx.filter = `blur(${blur}px)`

  for (const word of words) {
    let x = word.x
    for (const r of word.runs) {
      const img = r.em && emojis.get(r.s)
      if (img) ctx.drawImage(img, x, word.y, size, size)
      else ctx.fillText(r.s, x, word.y)
      x += r.em ? size : ctx.measureText(r.s).width
    }
  }
  return canvas
}

async function renderBratImage(text, theme, blur) {
  fs.mkdirSync(CACHE, { recursive: true })
  if (!fs.existsSync(FONT)) await download(FONT_URL, FONT)
  GlobalFonts.registerFromPath(FONT, 'Impact')

  const plan = layout(createCanvas(SIZE, SIZE).getContext('2d'), text)
  const needed = new Set(plan.words.flatMap((w) => w.runs.filter((r) => r.em).map((r) => r.s)))
  const emojis = new Map(await Promise.all([...needed].map(async (e) => [e, await emojiImage(e)])))

  return drawStill(plan, emojis, theme, blur).toBuffer('image/png')
}

// Paksa alpha supaya sharp menulis webp dalam kontainer VP8X (dibutuhkan biar chunk EXIF valid).
function addExif(webp, pack, author) {
  if (webp.toString('ascii', 12, 16) !== 'VP8X') return webp
  const json = Buffer.from(JSON.stringify({ 'sticker-pack-id': 'brat', 'sticker-pack-name': pack, 'sticker-pack-publisher': author }))
  const head = Buffer.from([0x49, 0x49, 0x2a, 0, 8, 0, 0, 0, 1, 0, 0x41, 0x57, 7, 0, 0, 0, 0, 0, 22, 0, 0, 0])
  head.writeUInt32LE(json.length, 14)
  const exif = Buffer.concat([head, json])
  const chunk = Buffer.alloc(8)
  chunk.write('EXIF')
  chunk.writeUInt32LE(exif.length, 4)
  const out = Buffer.concat([webp, chunk, exif, Buffer.alloc(exif.length % 2)])
  out[20] |= 0x08
  out.writeUInt32LE(out.length - 8, 4)
  return out
}

async function toStickerWebp(png) {
  return sharp(png).ensureAlpha().resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 90 }).toBuffer()
}

const help = (p) => `Format: ${p}brat <teks>  (atau reply pesan)
Contoh: ${p}brat yang ini anak baik 😭

🎨 Warna: ${Object.keys(THEMES).join(', ')}
💧 Blur : -blur=1 s/d -blur=3
Contoh lengkap: ${p}brat -hijau -blur=1 halo dunia`

export default {
  name: 'brat',
  alias: ['bratimg', 'brattext'],
  category: 'maker',
  desc: 'Stiker teks gaya brat (gambar diam, tanpa ffmpeg)',

  async run({ m, sock, text, reply, prefix }) {
    const quoted = m.quoted?.message
    const input = text || quoted?.conversation || quoted?.extendedTextMessage?.text || m.quoted?.text || ''
    let theme = 'white', blur = 0
    const clean = String(input).replace(FLAGS, (_, flag) => {
      const f = flag.toLowerCase()
      if (f.startsWith('blur=')) blur = Math.min(3, Number(f.slice(5)) || 0)
      else theme = f
      return ''
    }).replace(/\s+/g, ' ').trim()

    if (!clean) return reply(help(prefix))
    if (clean.length > MAX_TEXT) return reply(`✗ Teks terlalu panjang! Maksimal ${MAX_TEXT} karakter.`)

    const react = (e) => sock.sendMessage(m.chat, { react: { text: e, key: m.key } }).catch(() => {})
    try {
      await react('⏳')
      const png = await renderBratImage(clean, theme, blur)
      const name = global.botName || 'Bot'
      const webp = addExif(await toStickerWebp(png), name, global.ownerName || name)
      await sock.sendMessage(m.chat, { sticker: webp }, { quoted: m.msg })
      await react('✅')
    } catch (e) {
      console.error('[brat]', e)
      await react('❌')
      await reply(`✗ Gagal membuat stiker brat: ${e.message}`)
    }
  }
}
