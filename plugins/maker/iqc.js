/*
 * Plugin : iqc — fake chat bubble gaya iMessage/iOS (status bar + bubble biru/putih).
 * Pakai  : .iqc <teks>   (atau reply pesan teks lalu .iqc)
 * Sumber : diambil dari reze_ai_MD_V15_0_0.zip (plugins/maker/iqc5.js) — dipilih
 *          versi ini (bukan plugins/sticker/iqcsticker.js) karena render LOKAL
 *          murni lewat canvas, tanpa panggil API luar atau upload ke CDN pihak
 *          ketiga. Wrapper internal reze (rbRun/rbRegister/wrapPlugin) dibuang,
 *          dikembalikan ke module.exports polos.
 * Ketergantungan: @napi-rs/canvas
 */
import _m130 from '@napi-rs/canvas'
const { createCanvas } = _m130

const WIDTH = 1080
const PAD = 56
const BG = '#f2f2f7'
const BUBBLE = '#ffffff'
const TEXT = '#111111'
const MUTED = '#777777'
const BLUE = '#0a84ff'

function wrapText(ctx, text, maxWidth, font) {
  ctx.font = font
  const words = String(text).trim().split(/\s+/)
  const lines = []
  let line = ''
  for (const word of words) {
    const test = line ? `${line} ${word}` : word
    if (ctx.measureText(test).width <= maxWidth) { line = test; continue }
    if (line) lines.push(line)
    line = word
  }
  if (line) lines.push(line)
  return lines.length ? lines : ['']
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function getClock() {
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hour12: false
  }).format(new Date()).replace('.', ':')
}

async function buildIqc(text, senderName) {
  const ctx0 = createCanvas(WIDTH, 900)
  const g = ctx0.getContext('2d')
  g.fillStyle = BG
  g.fillRect(0, 0, WIDTH, 900)

  g.fillStyle = '#000000'
  g.font = 'bold 31px sans-serif'
  g.fillText('9:41', PAD, 54)
  g.font = 'bold 24px sans-serif'
  g.fillText('LTE', WIDTH - 150, 54)
  g.fillText('100%', WIDTH - 92, 54)

  const bubbleX = PAD, bubbleY = 115, bubbleW = WIDTH - PAD * 2
  const textFont = '38px sans-serif'
  const lines = wrapText(g, text, bubbleW - 64, textFont)
  const lineHeight = 52
  const bubbleH = Math.max(160, 86 + lines.length * lineHeight)

  g.fillStyle = BUBBLE
  roundedRect(g, bubbleX, bubbleY, bubbleW, bubbleH, 38)
  g.fill()

  g.fillStyle = BLUE
  g.font = 'bold 25px sans-serif'
  g.fillText(senderName, bubbleX + 34, bubbleY + 46)

  g.fillStyle = TEXT
  g.font = textFont
  lines.forEach((line, i) => g.fillText(line, bubbleX + 34, bubbleY + 104 + i * lineHeight))

  const footerY = bubbleY + bubbleH - 26
  g.fillStyle = MUTED
  g.font = '23px sans-serif'
  g.fillText(getClock(), WIDTH - PAD - 105, footerY)
  g.fillText('✓✓', WIDTH - PAD - 54, footerY)

  return ctx0.toBuffer('image/png')
}

export default {
  name: 'iqc',
  alias: ['fakequote', 'iosquote'],
  category: 'maker',
  desc: 'Fake chat bubble gaya iMessage/iOS, render lokal tanpa API eksternal',

  async run({ m, sock, text, reply, prefix }) {
    const quoted = m.quoted?.message
    const target = String(text || quoted?.conversation || quoted?.extendedTextMessage?.text || '').trim()

    if (!target) {
      return reply(
        `💬 *FAKE QUOTE iOS*\n\n` +
        `Gunakan:\n` +
        `• ${prefix}iqc teks kamu\n` +
        `• Reply pesan teks lalu ${prefix}iqc\n\n` +
        `Fitur ini bekerja lokal tanpa API eksternal.`
      )
    }
    if (target.length > 300) return reply('✗ Maksimal *300* karakter!')

    const react = (e) => sock.sendMessage(m.chat, { react: { text: e, key: m.key } }).catch(() => {})
    try {
      await react('⏳')
      const senderName = global.botName || 'Bot'
      const imageBuffer = await buildIqc(target, senderName)
      await sock.sendMessage(m.chat, { image: imageBuffer, mimetype: 'image/png', caption: '✨ IQC generated' }, { quoted: m.msg })
      await react('✅')
    } catch (e) {
      console.error('[iqc]', e)
      await react('❌')
      await reply('❌ Gagal membuat IQC. Silakan coba lagi.')
    }
  }
}
