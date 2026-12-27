// cr: Angela Multi Device — Creator: Kyu (Mommy Kyu) © 2026
// konversi ke format haimiya md ESM handler: haimiya md kureza
// plugin: ketagihan — meme maker "KETAGIHAN <teks>?"
// command: .ketagihan Angela

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const TEMPLATE_URL = 'https://raw.githubusercontent.com/KyuuX444/media-bot/main/ketagihan.jpeg'
const FONT_URL     = 'https://github.com/googlefonts/roboto/raw/main/src/hinted/Roboto-Medium.ttf'
const TEMPLATE_PATH = path.join(os.tmpdir(), 'ketagihan-template.jpeg')
const FONT_PATH     = path.join(os.tmpdir(), 'Roboto-Medium.ttf')
const MAX_CHARS     = 25

// lazy-load @napi-rs/canvas — tidak error kalau belum diinstall sampai command dipanggil
let _cv = null
const cv = () => {
  if (!_cv) _cv = (await import('@napi-rs/canvas'))
  return _cv
}

async function download(url, timeout = 20000) {
  const res = await fetch(url, { signal: AbortSignal.timeout(timeout) })
  if (!res.ok) throw new Error(`HTTP ${res.status} saat unduh aset`)
  return Buffer.from(await res.arrayBuffer())
}

let fontOk = null
async function ensureFont() {
  if (fontOk !== null) return fontOk
  try {
    if (!fs.existsSync(FONT_PATH)) fs.writeFileSync(FONT_PATH, await download(FONT_URL))
    ;(await cv()).GlobalFonts.registerFromPath(FONT_PATH, 'Roboto')
    fontOk = true
  } catch (e) {
    console.log('[KETAGIHAN] font Roboto gagal, pakai sans-serif:', e.message)
    try { fs.unlinkSync(FONT_PATH) } catch {}
    fontOk = false
  }
  return fontOk
}

async function getTemplate() {
  if (!fs.existsSync(TEMPLATE_PATH)) fs.writeFileSync(TEMPLATE_PATH, await download(TEMPLATE_URL))
  try {
    return await (await cv()).loadImage(fs.readFileSync(TEMPLATE_PATH))
  } catch (e) {
    try { fs.unlinkSync(TEMPLATE_PATH) } catch {}
    throw new Error('Template gambar tidak valid / gagal diunduh')
  }
}

async function drawKetagihan(img, customText, hasRoboto) {
  const { createCanvas } = await cv()
  const canvas = createCanvas(img.width, img.height)
  const ctx    = canvas.getContext('2d')
  ctx.drawImage(img, 0, 0)

  const cleanTop  = customText.replace(/\?+$/, '')
  const topText   = `${cleanTop.toUpperCase()}?`
  const topFontSz = cleanTop.length > 11 ? Math.max(48, Math.floor(88 * (11 / cleanTop.length))) : 88

  ctx.fillStyle    = '#FFFFFF'
  ctx.strokeStyle  = '#FFFFFF'
  ctx.lineWidth    = 4
  ctx.font         = `900 ${topFontSz}px sans-serif`
  ctx.textAlign    = 'center'
  ctx.textBaseline = 'middle'
  ctx.strokeText(topText, canvas.width / 2, 628, 760)
  ctx.fillText(topText, canvas.width / 2, 628, 760)

  const cleanSub = cleanTop.replace(/^main\s+/i, '')
  ctx.fillStyle    = '#141414'
  ctx.fillRect(118, 1095, 880, 54)
  ctx.fillStyle    = '#F1F1F1'
  ctx.font         = `41px ${hasRoboto ? 'Roboto' : 'sans-serif'}`
  ctx.textAlign    = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText(`Main ${cleanSub} ...`, 124, 1122, 860)

  return canvas.toBuffer('image/jpeg')
}

let handler = async (m, { sock, text, prefix, command, reply }) => {
  const customText = String(text || '').trim()

  if (!customText) {
    return reply(
      `❌ *Format Salah!*\n\n` +
      `Contoh:\n> ${prefix}${command} Angela\n\n` +
      `📌 Maks ${MAX_CHARS} karakter.`
    )
  }

  if (customText.length > MAX_CHARS) {
    return reply(`⚠️ Teks maksimal ${MAX_CHARS} karakter agar tetap rapi!`)
  }

  await m.react('⏳')

  try {
    const hasRoboto = await ensureFont()
    const img       = await getTemplate()
    const buffer    = await drawKetagihan(img, customText, hasRoboto)

    await sock.sendMessage(m.chat, {
      image:   buffer,
      caption: `✨ *KETAGIHAN ${customText.toUpperCase()}?*`
    }, { quoted: m })

    await m.react('✅')
  } catch (err) {
    console.log('[KETAGIHAN]', err?.stack || err)
    await m.react('❌')
    reply(`⚠️ Gagal membuat gambar: ${err.message}`)
  }
}

handler.command = ['ketagihan']
handler.help    = ['ketagihan <teks>']
handler.tags    = ['maker']

export default handler
