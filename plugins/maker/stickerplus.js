// Paket stiker tambahan (port dari kategori sticker Haimiya MD, ditulis ulang mandiri — tanpa API key & tanpa mesin Rzplus)
//   .ttp <teks>            teks -> stiker (flag warna: -merah -biru -hijau -kuning -pink -ungu -hitam)
//   .smeme atas|bawah      foto/stiker -> stiker meme (reply / kirim gambar)
//   .emojimix 😂🔥         gabung 2 emoji (Emoji Kitchen)
import _m135 from '@napi-rs/canvas'
const { createCanvas, loadImage, GlobalFonts } = _m135
import sharp from 'sharp'
import fs from 'fs'
import path from 'path'
import os from 'os'
import _m136 from '../../lib/basic/media.js'
const { mediaOf } = _m136
import st from '../../lib/basic/sticker.js'

const FONT_FILE = path.join(os.tmpdir(), 'brat-cache', 'impact.ttf') // dibagi dengan brat.js
const FONT_URL = 'https://cdn.jsdelivr.net/gh/Napoleon-Fibonacci/assets@main/font/impact.ttf'
let fontReady = null
function ensureFont() {
  if (fontReady) return fontReady
  fontReady = (async () => {
    try {
      if (!fs.existsSync(FONT_FILE)) {
        fs.mkdirSync(path.dirname(FONT_FILE), { recursive: true })
        const r = await fetch(FONT_URL, { signal: AbortSignal.timeout(20000) })
        if (!r.ok) throw new Error(r.status)
        fs.writeFileSync(FONT_FILE, Buffer.from(await r.arrayBuffer()))
      }
      GlobalFonts.registerFromPath(FONT_FILE, 'ImpactRz')
      return 'ImpactRz'
    } catch { return 'sans-serif' }
  })()
  return fontReady
}

const COLORS = { putih: '#ffffff', hitam: '#111111', merah: '#ff3b3b', biru: '#3b82f6', hijau: '#22c55e', kuning: '#facc15', pink: '#ff7ab8', ungu: '#a855f7', oranye: '#fb923c' }

function wrap(ctx, text, maxW) {
  const lines = []
  for (const para of String(text).split(/\r?\n/)) {
    let line = ''
    for (const word of para.split(/\s+/)) {
      const test = line ? `${line} ${word}` : word
      if (ctx.measureText(test).width <= maxW || !line) line = test
      else { lines.push(line); line = word }
    }
    lines.push(line)
  }
  return lines
}

async function sendSticker(sock, m, webp, config) {
  const pack = (config?.get && config.get('packname')) || 'Haimiya MD'
  const author = (config?.get && config.get('author')) ?? ''
  return sock.sendMessage(m.chat, { sticker: await st.setExif(webp, pack, author) }, { quoted: m.msg })
}

async function ttp(text, color, font) {
  const S = 512, c = createCanvas(S, S), x = c.getContext('2d')
  x.textAlign = 'center'; x.textBaseline = 'middle'
  let size = 220, lines
  for (; size >= 28; size -= 6) {
    x.font = `${size}px ${font}`
    lines = wrap(x, text, S - 60)
    if (lines.length * size * 1.1 <= S - 40 && lines.every((l) => x.measureText(l).width <= S - 40)) break
  }
  const lh = size * 1.1, top = S / 2 - ((lines.length - 1) * lh) / 2
  x.lineJoin = 'round'; x.lineWidth = Math.max(4, size / 8); x.strokeStyle = color === '#111111' ? '#ffffff' : '#000000'; x.fillStyle = color
  lines.forEach((l, i) => { x.strokeText(l, S / 2, top + i * lh); x.fillText(l, S / 2, top + i * lh) })
  return sharp(c.toBuffer('image/png')).webp({ quality: 90 }).toBuffer()
}

async function smeme(img, top, bottom, font) {
  const base = await sharp(img).rotate().resize(512, 512, { fit: 'cover' }).png().toBuffer()
  const c = createCanvas(512, 512), x = c.getContext('2d')
  x.drawImage(await loadImage(base), 0, 0)
  x.textAlign = 'center'; x.fillStyle = '#fff'; x.strokeStyle = '#000'; x.lineJoin = 'round'
  const draw = (txt, atTop) => {
    if (!txt) return
    txt = txt.toUpperCase()
    let size = 64, lines
    for (; size >= 20; size -= 4) { x.font = `${size}px ${font}`; lines = wrap(x, txt, 480); if (lines.length <= 3) break }
    x.lineWidth = Math.max(4, size / 7); x.textBaseline = 'top'
    const lh = size * 1.05, h = lines.length * lh
    const y0 = atTop ? 10 : 512 - h - 14
    lines.forEach((l, i) => { x.strokeText(l, 256, y0 + i * lh); x.fillText(l, 256, y0 + i * lh) })
  }
  draw(top, true); draw(bottom, false)
  return sharp(c.toBuffer('image/png')).webp({ quality: 85 }).toBuffer()
}

export default {
  platform: 'whatsapp',
  name: 'stickerplus',
  command: ['ttp', 'smeme', 'stickermeme', 'emojimix', 'mixemoji', 'emix'],
  multi: true,
  hidden: ['stickermeme', 'mixemoji', 'emix'],
  category: 'maker',
  desc: 'Stiker teks / meme / emoji / quote',
  descs: {
    ttp: 'Teks jadi stiker (.ttp -merah halo)',
    smeme: 'Stiker meme: reply gambar lalu .smeme atas|bawah',
    emojimix: 'Gabung 2 emoji jadi stiker (.emojimix 😂🔥)'
  },

  async run({ sock, m, command, text, reply, prefix, config }) {
    const cmd = String(command).toLowerCase()

    if (cmd === 'ttp') {
      let color = COLORS.putih
      const t = text.replace(/(^|\s)-(\w+)/g, (all, sp, w) => (COLORS[w.toLowerCase()] ? ((color = COLORS[w.toLowerCase()]), '') : all)).trim() || m.quoted?.text || ''
      if (!t) return reply(`Contoh: ${prefix}ttp halo dunia\nWarna: ${prefix}ttp -merah halo`)
      if (t.length > 150) return reply('Maksimal 150 karakter.')
      return sendSticker(sock, m, await ttp(t, color, await ensureFont()), config)
    }

    if (cmd === 'smeme' || cmd === 'stickermeme') {
      const media = mediaOf(m)
      if (!media || !['image', 'sticker'].includes(media.kind)) return reply(`Reply / kirim gambar dengan caption ${prefix}smeme atas|bawah`)
      if (!text.trim()) return reply(`Contoh: ${prefix}smeme teks atas|teks bawah`)
      const [top, bottom] = text.split('|').map((s) => s.trim())
      return sendSticker(sock, m, await smeme(await media.download(), top, bottom, await ensureFont()), config)
    }

    if (['emojimix', 'mixemoji', 'emix'].includes(cmd)) {
      const emo = text.match(/\p{Extended_Pictographic}(?:\uFE0F)?/gu)
      if (!emo || emo.length < 2) return reply(`Masukkan 2 emoji.\nContoh: ${prefix}emojimix 😂🔥`)
      const q = `${emo[0]}_${emo[1]}`
      const url = `https://tenor.googleapis.com/v2/featured?key=AIzaSyACvEq5cnT7AcHpDd_-ZtmJWMvk7ZPOyeA&contentfilter=high&media_filter=png_transparent&component=proactive&collection=emoji_kitchen_v5&q=${encodeURIComponent(q)}`
      let img
      try {
        const j = await (await fetch(url, { signal: AbortSignal.timeout(20000) })).json()
        const link = j.results?.[0]?.media_formats?.png_transparent?.url
        if (!link) return reply('Kombinasi emoji itu tidak tersedia, coba emoji lain.')
        img = Buffer.from(await (await fetch(link, { signal: AbortSignal.timeout(20000) })).arrayBuffer())
      } catch (e) { return reply(`Gagal mengambil emojimix: ${e.message}`) }
      return sendSticker(sock, m, await st.fromImage(img), config)
    }

  }
}
