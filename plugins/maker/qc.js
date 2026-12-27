/*
 * Plugin : qc — "quote card" gaya anime quote (teks italic + nama + karakter di kanan).
 * Pakai  : .qc <teks> | <nama> | <1-5 / url / random>
 *          Reply/kirim foto + caption .qc <teks> | <nama>  -> foto itu jadi karakternya
 * Contoh : .qc Aku lelah tapi harus tetap jalan. | Irfan | 2
 * Sumber : diambil dari reze-md__7_.zip (plugins/maker/quotedchar.js), command
 *          diringkas jadi "qc" (alias lama tetap ada: quotedchar/qchar/animequote).
 * Font   : taruh Poppins-Regular.ttf di <root-project>/assets/fonts/ — kalau
 *          tidak ada, otomatis fallback ke sans-serif bawaan sistem.
 * Ketergantungan: @napi-rs/canvas, axios
 */
const __dirname = import.meta.dirname
import _m133 from '@napi-rs/canvas'
const { createCanvas, loadImage, GlobalFonts } = _m133
import axios from 'axios'
import fs from 'fs'
import path from 'path'

const ROOT = path.join(__dirname, '..', '..')
const FONT_FILE = path.join(ROOT, 'assets', 'fonts', 'Poppins-Regular.ttf')

const CHAR_LIST = [
  'https://www.upload.ee/image/20017745/gcvqstbl.jpg',
  'https://www.upload.ee/image/20017755/pwccvlgo.jpg',
  'https://www.upload.ee/image/20017758/vjdylphq.jpg',
  'https://www.upload.ee/image/20017760/xddhtawm.jpg',
  'https://www.upload.ee/image/20017762/txvcnhqi.jpg'
]
const DEFAULT_QUOTE = 'Yang paling sakit bukan ditinggalkan, tapi melihatmu bahagia tanpa aku, seolah aku tidak pernah ada.'
const DEFAULT_NAME = 'Irfan'

let fontReady = false
let autoIdx = 0

function fontName() {
  if (fontReady) return 'QuoteSans'
  try {
    GlobalFonts.registerFromPath(FONT_FILE, 'QuoteSans')
    fontReady = true
    return 'QuoteSans'
  } catch {
    return 'sans-serif'
  }
}

const isUrl = (t) => { try { return ['http:', 'https:'].includes(new URL(t).protocol) } catch { return false } }

function wrapLines(ctx, text, maxWidth) {
  const words = text.split(/\s+/)
  const lines = []
  let line = ''
  for (const w of words) {
    const test = line ? `${line} ${w}` : w
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = w }
    else line = test
  }
  if (line) lines.push(line)
  return lines
}

function parseArgs(raw, hasImage) {
  const parts = String(raw || '').split('|').map((s) => s.trim()).filter(Boolean)
  const quote = parts[0] || DEFAULT_QUOTE
  const author = parts[1] || DEFAULT_NAME
  const pick = parts[2] || ''

  let selector, label
  if (hasImage && !pick) {
    selector = '__IMAGE__'; label = 'Custom (Reply/Kirim Foto)'
  } else if (isUrl(pick)) {
    selector = pick; label = 'Custom (URL)'
  } else if (/^\d+$/.test(pick)) {
    const i = Math.max(0, Math.min(CHAR_LIST.length - 1, parseInt(pick, 10) - 1))
    selector = CHAR_LIST[i]; label = `Char #${i + 1}`
  } else if (/^(random|acak)$/i.test(pick)) {
    const i = Math.floor(Math.random() * CHAR_LIST.length)
    selector = CHAR_LIST[i]; label = `Char #${i + 1} (Random)`
  } else {
    const i = autoIdx % CHAR_LIST.length
    autoIdx++
    selector = CHAR_LIST[i]; label = `Char #${i + 1} (Auto)`
  }
  return { quote, author, selector, label }
}

async function fetchCharBuffer(selector) {
  if (isUrl(selector)) {
    const { data } = await axios.get(selector, { responseType: 'arraybuffer', timeout: 20000 })
    return Buffer.from(data)
  }
  if (fs.existsSync(selector)) return fs.readFileSync(selector)
  throw new Error('sumber gambar karakter tidak valid')
}

export default {
  name: 'qc',
  alias: ['quotedchar', 'qchar', 'quotechar', 'animequote'],
  category: 'maker',
  desc: 'Gambar kutipan ala anime quote (teks + nama + karakter)',

  async run({ m, sock, text, reply, prefix }) {
    const help = [
      `Format: ${prefix}qc <teks_utama> | <nama> | <nomor_char 1-${CHAR_LIST.length}>`,
      '',
      `Pilihan karakter bawaan: 1 s/d ${CHAR_LIST.length} (atau kosongkan = ganti otomatis / url / random)`,
      '',
      'Contoh:',
      `• ${prefix}qc  (langsung jadi, teks & char otomatis)`,
      `• ${prefix}qc Aku lelah tapi harus tetap jalan. | Irfan`,
      `• ${prefix}qc Aku lelah tapi harus tetap jalan. | Irfan | 2`,
      `• Reply/kirim foto + caption ${prefix}qc <teks> | <nama>  (foto itu jadi karakternya)`
    ].join('\n')

    const raw = text || ''
    if (/^--?help$/i.test(raw.trim())) return reply(help)

    const target = m.isImage ? m : (m.quoted?.type === 'imageMessage' ? m.quoted : null)
    const { quote, author, selector, label } = parseArgs(raw, !!target)

    const react = (e) => sock.sendMessage(m.chat, { react: { text: e, key: m.key } }).catch(() => {})
    await react('🖋️')

    try {
      const font = fontName()
      const charBuf = selector === '__IMAGE__' ? await target.download() : await fetchCharBuffer(selector)
      if (!charBuf || !Buffer.isBuffer(charBuf)) {
        return reply('Gagal memuat gambar karakter. Pastikan link di CHAR_LIST aktif atau reply sebuah foto!')
      }

      const W = 1000, H = 1000
      const canvas = createCanvas(W, H)
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, W, H)

      const img = await loadImage(charBuf)
      const scale = H / img.height
      const drawW = img.width * scale
      let x = 735 - drawW / 2
      if (x + drawW < W) x = W - drawW
      if (x < 420) x = 420
      ctx.drawImage(img, x, 0, drawW, H)

      const fadeLeft = ctx.createLinearGradient(x, 0, x + 115, 0)
      fadeLeft.addColorStop(0, 'rgba(255,255,255,1)')
      fadeLeft.addColorStop(0.45, 'rgba(255,255,255,0.35)')
      fadeLeft.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = fadeLeft
      ctx.fillRect(x - 2, 0, 120, H)

      const fadeTextBg = ctx.createLinearGradient(435, 0, 515, 0)
      fadeTextBg.addColorStop(0, 'rgba(255,255,255,1)')
      fadeTextBg.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = fadeTextBg
      ctx.fillRect(0, 0, 515, H)

      const MARGIN_X = 92
      const MAX_TEXT_W = 415
      const cleanQuote = quote.replace(/^["""']+/, '').replace(/["""']+$/, '').trim()
      const body = `"${cleanQuote}"`

      let size = 52
      let lineH = 68
      let lines = []
      ctx.textAlign = 'left'
      ctx.textBaseline = 'alphabetic'
      do {
        ctx.font = `italic 500 ${size}px "${font}", sans-serif`
        lines = wrapLines(ctx, body, MAX_TEXT_W)
        lineH = Math.round(size * 1.32)
        if (lines.length * lineH <= 560) break
        size -= 3
      } while (size >= 28)

      const GAP = 62
      const authorSize = Math.max(24, Math.round(size * 0.54))
      const blockH = lines.length * lineH + GAP + authorSize
      const startY = Math.round((H - blockH) / 2) + size * 0.8

      ctx.fillStyle = '#0f0f0f'
      ctx.font = `italic 500 ${size}px "${font}", sans-serif`
      lines.forEach((ln, i) => ctx.fillText(ln, MARGIN_X, startY + i * lineH))

      const authorName = author.replace(/^[-—–\s]+/, '').trim()
      const authorY = startY + (lines.length - 1) * lineH + GAP + 25
      ctx.font = `italic 500 ${authorSize}px "${font}", sans-serif`
      ctx.fillStyle = '#141414'
      ctx.fillText(`— ${authorName}`, MARGIN_X, authorY)

      const buffer = canvas.toBuffer('image/jpeg', 95)
      await sock.sendMessage(m.chat, {
        image: buffer,
        caption: `*QUOTE CARD* (${label})\n\n"${cleanQuote}"\n— *${authorName}*`
      }, { quoted: m.msg })
    } catch (e) {
      await reply(`Terjadi kesalahan saat membuat Quote Card:\n${e?.message || String(e)}`)
    } finally {
      await react('')
    }
  }
}
