/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : 𝘾𝙍𝙀𝘼𝙏𝙊𝙍 : @rnzdzy_ (Base Poster: Sinjuganteng)
 * © : 𝙒𝙃𝘼𝙏𝙎𝘼𝙋𝙋 : wa.me/6283165835004
 * © : 𝘾𝙃𝘼𝙉𝙉𝙀𝙇 : https://whatsapp.com/channel/0029Vb91zWW2UPBL81ZqwJ39
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
 * POSTERMUSIC V2 (Die For You Halftone Style)
 * Usage : .postermusicv2 artis|judul (kirim foto / reply foto)
 * Alias : .postermusic2, .postermusikv2, .postermusik2, .posterlagu, .dfy
*/

import fs from 'fs'
import path from 'path'
import axios from 'axios'
import FormData from 'form-data'
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas'

const FONT_CANDIDATES = [
  path.resolve(process.cwd(), 'assets/brat/viral-anton.ttf'),
  path.resolve(process.cwd(), 'assets/brat/classic-impact.ttf'),
  '/usr/share/fonts/truetype/noto/NotoSansDisplay-CondensedBlack.ttf',
  '/usr/share/fonts/truetype/noto/NotoSans-CondensedBlack.ttf',
  path.resolve(process.cwd(), 'assets/fonts/Inter-Bold.ttf')
]

const FAMILY = 'DFY, Anton, "Arial Black", Impact, "Helvetica Neue", Arial, sans-serif'

let fontRegistered = false
function ensureFont() {
  if (fontRegistered) return
  for (const fp of FONT_CANDIDATES) {
    if (fp && fs.existsSync(fp)) {
      try {
        if (GlobalFonts.registerFromPath(fp, 'DFY')) {
          fontRegistered = true
          return
        }
      } catch {}
    }
  }
}
ensureFont()

const OUT = 1080
const REF = 736
const MAX_RATIO = 1.15
const CENTER_X = 0.53
const HEAD_TOP = 61 / REF

const RED = 'rgb(230,28,66)'
const YELLOW = 'rgb(242,202,33)'

const ROW_TOP = 73
const ROW_PITCH = 85.1667
const ROW_H = 76
const ROW_COUNT = 7
const ROW_MID = 3

const DEFAULT_ARTIST = 'The Weeknd'
const DEFAULT_TITLE = 'Die For You'
const MAX_ARTIST = 30
const MAX_TITLE = 30

const SPAN_X0 = 44
const SPAN_X1 = 691
const WORD_GAP = 36
const MAX_STRETCH = 2.2
const LABEL_W = 161
const LABEL_MAX_W = 360

const DEFAULT_WORDS = [
  ['DIE', 44, 206],
  ['FOR', 237, 440],
  ['YOU', 481, 691]
]

const LABELS = [
  { top: 48.5, h: 17, x: 44, align: 'left' },
  { top: 669.5, h: 17, x: 690, align: 'right' }
]

const LUT_STOPS = [
  [0.0, [22, 9, 16]],
  [0.3, [40, 12, 22]],
  [0.62, [140, 30, 44]],
  [0.8, [214, 44, 60]],
  [1.0, [240, 70, 76]]
]

function clamp(v, a = 0, b = 1) {
  return v < a ? a : v > b ? b : v
}

function buildLut() {
  const lut = new Uint8ClampedArray(256 * 3)
  for (let i = 0; i < 256; i++) {
    const t = i / 255
    let a = 0
    while (a < LUT_STOPS.length - 2 && t > LUT_STOPS[a + 1][0]) a++
    const [t0, c0] = LUT_STOPS[a]
    const [t1, c1] = LUT_STOPS[a + 1]
    const k = clamp((t - t0) / (t1 - t0))
    for (let c = 0; c < 3; c++) lut[i * 3 + c] = c0[c] + (c1[c] - c0[c]) * k
  }
  return lut
}

const LUT = buildLut()

function hasAlpha(img) {
  const c = createCanvas(64, 64).getContext('2d')
  c.drawImage(img, 0, 0, 64, 64)
  const d = c.getImageData(0, 0, 64, 64).data
  let n = 0
  for (let i = 3; i < d.length; i += 4) {
    if (d[i] < 245) n++
  }
  return n > 64 * 64 * 0.02
}

async function removeBg(buffer, attempt = 1) {
  const srcImg = await loadImage(buffer).catch(() => null)
  if (srcImg && hasAlpha(srcImg)) return buffer

  const form = new FormData()
  form.append('image', buffer, { filename: 'image.jpg' })
  form.append('format', 'png')
  form.append('model', 'v1')

  try {
    const res = await axios.post('https://api2.pixelcut.app/image/matte/v1', form, {
      headers: {
        ...form.getHeaders(),
        'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Mobile Safari/537.36',
        Accept: 'application/json, text/plain, */*',
        'sec-ch-ua': '"Chromium";v="139", "Not;A=Brand";v="99"',
        'x-locale': 'en',
        'x-client-version': 'web:pixa.com:4a5b0af2',
        'sec-ch-ua-mobile': '?1',
        'sec-ch-ua-platform': '"Android"',
        origin: 'https://www.pixa.com',
        referer: 'https://www.pixa.com/'
      },
      responseType: 'arraybuffer',
      timeout: 30000
    })
    const out = Buffer.from(res.data)
    const isPng = out.length > 64 && out[0] === 0x89 && out[1] === 0x50 && out[2] === 0x4e && out[3] === 0x47
    if (!isPng) throw new Error('Respons removebg bukan PNG valid')
    return out
  } catch (err) {
    const status = err?.response?.status || 0
    if (attempt < 3 && (status === 429 || status >= 500 || !status)) {
      await new Promise((r) => setTimeout(r, 700 * attempt))
      return removeBg(buffer, attempt + 1)
    }
    throw new Error(`Gagal hapus background: ${err?.message || err}`)
  }
}

function boxBlur(src, w, h, r) {
  const tmp = new Float32Array(w * h)
  const out = new Float32Array(w * h)
  const d = r * 2 + 1
  for (let y = 0; y < h; y++) {
    const row = y * w
    let acc = 0
    for (let x = -r; x <= r; x++) acc += src[row + Math.min(w - 1, Math.max(0, x))]
    for (let x = 0; x < w; x++) {
      tmp[row + x] = acc / d
      acc += src[row + Math.min(w - 1, x + r + 1)] - src[row + Math.max(0, x - r)]
    }
  }
  for (let x = 0; x < w; x++) {
    let acc = 0
    for (let y = -r; y <= r; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x]
    for (let y = 0; y < h; y++) {
      out[y * w + x] = acc / d
      acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x]
    }
  }
  return out
}

function blur(src, w, h, r, passes) {
  let cur = src
  for (let i = 0; i < passes; i++) cur = boxBlur(cur, w, h, r)
  return cur
}

function findBounds(data, cw, ch) {
  const cols = new Uint32Array(cw)
  const rows = new Uint32Array(ch)
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      if (data[(y * cw + x) * 4 + 3] > 40) {
        cols[x]++
        rows[y]++
      }
    }
  }
  const tx = Math.max(2, ch * 0.004)
  const ty = Math.max(2, cw * 0.004)
  let minX = 0
  let maxX = cw - 1
  let minY = 0
  let maxY = ch - 1
  while (minX < cw && cols[minX] <= tx) minX++
  while (maxX > minX && cols[maxX] <= tx) maxX--
  while (minY < ch && rows[minY] <= ty) minY++
  while (maxY > minY && rows[maxY] <= ty) maxY--
  if (minX >= maxX || minY >= maxY) throw new Error('Orang di foto tidak terdeteksi')
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 }
}

function measure(ctx, text) {
  ensureFont()
  const size = 200
  const lw = size * 0.03
  ctx.font = `900 ${size}px ${FAMILY}`
  const cap = ctx.measureText('E').actualBoundingBoxAscent
  const m = ctx.measureText(text)
  const tw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight
  if (!cap || !tw) throw new Error('Font tidak terbaca, cek file font di assets/brat/viral-anton.ttf')
  return { lw, cap, m, tw }
}

function naturalWidth(ctx, text, h) {
  const { lw, cap, tw } = measure(ctx, text)
  return ((tw + lw) * h) / (cap + lw)
}

function layoutTitle(ctx, title) {
  if (title === DEFAULT_TITLE.toUpperCase()) return DEFAULT_WORDS

  const span = SPAN_X1 - SPAN_X0 + 1
  const base = title.split(' ').filter(Boolean)
  if (!base.length) return DEFAULT_WORDS

  const fit = (words) => {
    const gap = Math.min(WORD_GAP, (span * 0.2) / Math.max(1, words.length - 1))
    const widths = words.map((w) => naturalWidth(ctx, w, ROW_H))
    const stretch = (span - gap * (words.length - 1)) / widths.reduce((a, b) => a + b, 0)
    return { words, gap, widths, stretch }
  }

  let f = fit(base)
  let guard = 0
  while (f.stretch > MAX_STRETCH && guard++ < 8) f = fit(f.words.concat(base))

  let x = SPAN_X0
  return f.words.map((word, i) => {
    const width = f.widths[i] * f.stretch
    const box = [word, x, x + width - 1]
    x += width + f.gap
    return box
  })
}

function layoutLabels(ctx, artist) {
  return LABELS.map(({ top, h, x, align }) => {
    const ratio = naturalWidth(ctx, artist, h) / naturalWidth(ctx, DEFAULT_ARTIST.toUpperCase(), h)
    const width = Math.min(LABEL_MAX_W, LABEL_W * ratio)
    const x0 = align === 'right' ? x - width + 1 : x
    return [artist, x0, x0 + width - 1, top, h]
  })
}

function drawWord(ctx, text, x0, x1, top, h, k) {
  const { lw, cap, m, tw } = measure(ctx, text)
  const sy = (h * k) / (cap + lw)
  const sx = ((x1 - x0 + 1) * k) / (tw + lw)
  ctx.save()
  ctx.translate(x0 * k + (m.actualBoundingBoxLeft + lw / 2) * sx, (top + h) * k - (lw / 2) * sy)
  ctx.scale(sx, sy)
  ctx.lineWidth = lw
  ctx.lineJoin = 'miter'
  ctx.miterLimit = 2
  ctx.fillStyle = YELLOW
  ctx.strokeStyle = YELLOW
  ctx.fillText(text, 0, 0)
  ctx.strokeText(text, 0, 0)
  ctx.restore()
}

function distress(canvas, W, H) {
  const ctx = canvas.getContext('2d')
  const img = ctx.getImageData(0, 0, W, H)
  const px = img.data
  for (let i = 0; i < W * H; i++) {
    const o = i * 4
    if (px[o + 3] === 0) continue
    if (Math.random() < 0.016) {
      px[o + 3] = 0
      continue
    }
    px[o + 1] += (Math.random() - 0.5) * 16
    px[o + 2] += (Math.random() - 0.5) * 12
  }
  ctx.putImageData(img, 0, 0)
}

function textRows(W, H, k, front, artist, title) {
  const layer = createCanvas(W, H)
  const ctx = layer.getContext('2d')
  const words = layoutTitle(ctx, title)
  if (front) {
    for (const [text, x0, x1] of words) {
      drawWord(ctx, text, x0, x1, ROW_TOP + ROW_PITCH * ROW_MID, ROW_H, k)
    }
    for (const [text, x0, x1, top, h] of layoutLabels(ctx, artist)) drawWord(ctx, text, x0, x1, top, h, k)
  } else {
    for (let i = 0; i < ROW_COUNT; i++) {
      if (i === ROW_MID) continue
      for (const [text, x0, x1] of words) drawWord(ctx, text, x0, x1, ROW_TOP + ROW_PITCH * i, ROW_H, k)
    }
  }
  distress(layer, W, H)
  return layer
}

function grunge(ctx, W, H, k) {
  const colors = ['rgba(242,202,33,', 'rgba(215,111,48,', 'rgba(210,148,27,']
  const patches = [[0, 150], [255, 335], [405, 475], [540, 600], [650, 736]]
  for (let i = 0; i < 1400; i++) {
    const y = Math.random() * REF
    const inPatch = patches.some(([a, b]) => y >= a && y <= b)
    if (!inPatch && Math.random() > 0.22) continue
    const x = Math.abs(Math.random() + Math.random() + Math.random() - 1.5) * 30
    if (x > 41) continue
    const s = (0.8 + Math.random() * 2.2) * k
    ctx.fillStyle = colors[(Math.random() * colors.length) | 0] + (0.45 + Math.random() * 0.5).toFixed(2) + ')'
    ctx.fillRect(x * k, y * k, s, s * (0.6 + Math.random() * 0.8))
  }
}

function shadePerson(layer, W, H) {
  const ctx = layer.getContext('2d')
  const img = ctx.getImageData(0, 0, W, H)
  const px = img.data
  const total = W * H

  const a = new Float32Array(total)
  for (let i = 0; i < total; i++) a[i] = px[i * 4 + 3] / 255
  const soft = blur(a, W, H, 1, 2)
  for (let i = 0; i < total; i++) a[i] = clamp((soft[i] - 0.12) / 0.76)

  const hist = new Uint32Array(256)
  let count = 0
  for (let i = 0; i < total; i++) {
    if (a[i] > 0.9) {
      const o = i * 4
      hist[Math.round(0.299 * px[o] + 0.587 * px[o + 1] + 0.114 * px[o + 2])]++
      count++
    }
  }
  let lo = 0
  let hi = 255
  if (count > 0) {
    let sum = 0
    for (let i = 0; i < 256; i++) {
      sum += hist[i]
      if (sum >= count * 0.02) {
        lo = i
        break
      }
    }
    sum = 0
    for (let i = 255; i >= 0; i--) {
      sum += hist[i]
      if (sum >= count * 0.02) {
        hi = i
        break
      }
    }
  }
  if (hi - lo < 40) {
    lo = 0
    hi = 255
  }
  const range = hi - lo

  const period = W * 0.0058
  const c = Math.SQRT1_2
  const tau = Math.PI * 2

  for (let i = 0; i < total; i++) {
    const o = i * 4
    const al = a[i]
    if (al <= 0.003) {
      px[o + 3] = 0
      continue
    }
    const x = i % W
    const y = (i / W) | 0
    let l = clamp((0.299 * px[o] + 0.587 * px[o + 1] + 0.114 * px[o + 2] - lo) / range)
    l = Math.pow(l, 2)
    const u = ((x + y) * c) / period
    const v = ((y - x) * c) / period
    const t = 0.5 + 0.25 * (Math.cos(tau * u) + Math.cos(tau * v))
    const ht = clamp((l * 1.15 - t) * 7 + 0.5)
    const m = clamp(ht * 0.72 + l * 0.28)
    const li = Math.round(m * 255) * 3
    px[o] = LUT[li]
    px[o + 1] = LUT[li + 1]
    px[o + 2] = LUT[li + 2]
    px[o + 3] = al * 255
  }
  ctx.putImageData(img, 0, 0)
}

function grain(canvas, W, H) {
  const ctx = canvas.getContext('2d')
  const img = ctx.getImageData(0, 0, W, H)
  const px = img.data
  for (let i = 0; i < W * H; i++) {
    const n = (Math.random() - 0.5) * 7
    const o = i * 4
    px[o] += n
    px[o + 1] += n
    px[o + 2] += n
  }
  ctx.putImageData(img, 0, 0)
}

export async function makeDieForYou(media, artist = DEFAULT_ARTIST, title = DEFAULT_TITLE) {
  const W = OUT
  const H = OUT
  const k = W / REF

  const canvas = createCanvas(W, H)
  const ctx = canvas.getContext('2d')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.fillStyle = RED
  ctx.fillRect(0, 0, W, H)
  grunge(ctx, W, H, k)

  const back = textRows(W, H, k, false, artist.toUpperCase(), title.toUpperCase())
  const front = textRows(W, H, k, true, artist.toUpperCase(), title.toUpperCase())

  const cut = await loadImage(await removeBg(media))
  const cw = cut.width
  const ch = cut.height
  const probe = createCanvas(cw, ch)
  const pctx = probe.getContext('2d')
  pctx.drawImage(cut, 0, 0)
  const box = findBounds(pctx.getImageData(0, 0, cw, ch).data, cw, ch)

  const sx = box.x
  const sy = box.y
  const sw = box.w
  const sh = Math.min(box.h, Math.round(sw * MAX_RATIO))

  const top = Math.round(H * HEAD_TOP)
  let scale = (H - top) / sh
  if (sw * scale > W * 1.1) scale = (W * 1.1) / sw
  const dw = sw * scale
  const dh = sh * scale
  const dx = W * CENTER_X - dw / 2
  const dy = H - dh

  const layer = createCanvas(W, H)
  const lctx = layer.getContext('2d')
  lctx.imageSmoothingEnabled = true
  lctx.imageSmoothingQuality = 'high'
  lctx.drawImage(cut, sx, sy, sw, sh, dx, dy, dw, dh)
  shadePerson(layer, W, H)

  ctx.drawImage(back, 0, 0)
  ctx.drawImage(layer, 0, 0)
  ctx.drawImage(front, 0, 0)

  grain(canvas, W, H)

  return canvas.toBuffer('image/jpeg', 95)
}

function cleanText(value) {
  return String(value || '')
    .replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\p{Emoji_Modifier}\u200d\ufe0f\u20e3]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function getInput(m, text, usedPrefix, command) {
  if (typeof text === 'string' && text.trim()) return text.trim()
  const raw = String(m.text || m.msg?.caption || m.body || '').trim()
  const head = `${usedPrefix}${command}`.toLowerCase()
  if (raw.toLowerCase().startsWith(head)) return raw.slice(head.length).trim()
  return raw.replace(/^\S?(?:postermusi[ck]v?2|posterlagu|dfy)\b\s*/i, '').trim()
}

function parseInput(input) {
  if (!input) {
    return { artist: DEFAULT_ARTIST, title: DEFAULT_TITLE }
  }
  const [artist, ...rest] = input.split('|')
  return {
    artist: cleanText(artist) || DEFAULT_ARTIST,
    title: cleanText(rest.join(' ')) || DEFAULT_TITLE
  }
}

function isImageMsg(msg) {
  if (!msg) return false
  const mime = msg.mimetype || msg.mime || msg.msg?.mimetype || ''
  if (/image\/(jpe?g|png|webp)/i.test(mime)) return true
  if (msg.mtype === 'imageMessage' || msg.type === 'imageMessage' || msg.message?.imageMessage) return true
  return false
}

async function downloadImageBuffer(q, sock) {
  if (typeof q?.download === 'function') {
    const buf = await q.download()
    if (Buffer.isBuffer(buf) && buf.length) return buf
  }
  if (typeof sock?.downloadMediaMessage === 'function') {
    const buf = await sock.downloadMediaMessage(q)
    if (Buffer.isBuffer(buf) && buf.length) return buf
  }
  throw new Error('Gagal download gambar')
}

const active = new Set()

const handler = async (m, extra = {}) => {
  const {
    rzx,
    sock: extraSock,
    conn,
    Reply,
    reply,
    usedPrefix,
    prefix: extraPrefix,
    command: extraCommand,
    text,
    isCreator = false,
    isRegistered,
    checkLimit,
    addLimit
  } = extra

  const sock = rzx || extraSock || conn
  const chat = m.chat || m.key?.remoteJid
  const say = (t) => (typeof Reply === 'function' ? Reply(t) : typeof reply === 'function' ? reply(t) : m.reply(t))
  const react = (emoji) => sock?.sendMessage(chat, { react: { text: emoji, key: m.key } }).catch(() => {})

  if (typeof isRegistered === 'function' && !isRegistered(m.sender) && !isCreator) {
    return say(global.mess?.verifikasi || '❌ Kamu belum terdaftar.')
  }
  if (typeof checkLimit === 'function' && checkLimit(m.sender, global.isPrem?.(m.sender), isCreator)) {
    return say(global.mess?.limit || '❌ Limit kamu sudah habis.')
  }

  const p = usedPrefix ?? extraPrefix ?? m.prefix ?? '.'
  const cmd = extraCommand || m.command || 'postermusicv2'

  const q = isImageMsg(m) ? m : isImageMsg(m.quoted) ? m.quoted : null
  if (!q) {
    return say(
      `❌ Reply gambar atau kirim gambar dengan caption *${p}${cmd} artis|judul*\n` +
        `Contoh: *${p}${cmd} Tulus|Monokrom*`
    )
  }

  const { artist, title } = parseInput(getInput(m, text, p, cmd))
  if (artist.length > MAX_ARTIST || title.length > MAX_TITLE) {
    return say(`❌ Kepanjangan. Nama artis maksimal ${MAX_ARTIST} huruf, judul maksimal ${MAX_TITLE} huruf`)
  }

  const lockKey = `${chat}|${m.sender}`
  if (active.has(lockKey)) {
    return say('⏳ Tunggu proses *postermusicv2* sebelumnya selesai dulu.')
  }
  active.add(lockKey)

  react('⏳')

  try {
    const media = await downloadImageBuffer(q, sock)
    const result = await makeDieForYou(media, artist, title)

    await sock.sendMessage(
      chat,
      { image: result, caption: `🎵 *${title}* — ${artist}` },
      { quoted: m }
    )

    if (typeof addLimit === 'function') addLimit(m.sender, global.isPrem?.(m.sender), isCreator)
    react('✅')
  } catch (err) {
    console.error('[POSTERMUSICV2]', err?.message || err)
    await say(`❌ Gagal: ${err?.message || 'Terjadi kesalahan saat membuat poster.'}`)
    react('❌')
  } finally {
    active.delete(lockKey)
  }
}

handler.help = ['postermusicv2 artis|judul', 'posterlagu artis|judul', 'dfy artis|judul']
handler.tags = ['canvas']
handler.command = ['postermusicv2', 'postermusikv2', 'postermusic2', 'postermusik2', 'posterlagu', 'dfy']
handler.limit = true

export default handler
