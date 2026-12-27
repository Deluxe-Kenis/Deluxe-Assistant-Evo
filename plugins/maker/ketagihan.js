/**
 * ketagihan — meme maker "KETAGIHAN <teks>?"
 *
 * Kode asli: Angela Multi Device — Creator: Kyu (Mommy Kyu) © 2026. Dont claim this code.
 * Hanya dikonversi ke format plugin Haimiya MD.
 *
 * Pakai:  .ketagihan Angela      (maks 25 karakter)
 * Butuh: @napi-rs/canvas. Template gambar & font diunduh sekali dari GitHub lalu disimpan di folder temp.
 */
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const TEMPLATE_URL = 'https://raw.githubusercontent.com/KyuuX444/media-bot/main/ketagihan.jpeg'
const FONT_URL = 'https://github.com/googlefonts/roboto/raw/main/src/hinted/Roboto-Medium.ttf'
const TEMPLATE_PATH = path.join(os.tmpdir(), 'ketagihan-template.jpeg')
const FONT_PATH = path.join(os.tmpdir(), 'Roboto-Medium.ttf')
const MAX_CHARS = 25

let _cv = null
const cv = () => _cv || (_cv = require('@napi-rs/canvas'))

async function download(url, timeout = 20000) {
  const res = await fetch(url, { signal: AbortSignal.timeout(timeout) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return Buffer.from(await res.arrayBuffer())
}

let fontOk = null
async function ensureFont() {
  if (fontOk !== null) return fontOk
  try {
    if (!fs.existsSync(FONT_PATH)) fs.writeFileSync(FONT_PATH, await download(FONT_URL))
    cv().GlobalFonts.registerFromPath(FONT_PATH, 'Roboto')
    fontOk = true
  } catch (e) {
    console.log('[KETAGIHAN] font Roboto gagal dimuat, pakai sans-serif:', e.message)
    try { fs.unlinkSync(FONT_PATH) } catch {}
    fontOk = false
  }
  return fontOk
}

async function getTemplate() {
  if (!fs.existsSync(TEMPLATE_PATH)) fs.writeFileSync(TEMPLATE_PATH, await download(TEMPLATE_URL))
  try {
    return await cv().loadImage(fs.readFileSync(TEMPLATE_PATH))
  } catch {
    try { fs.unlinkSync(TEMPLATE_PATH) } catch {}   // file rusak (mis. halaman error), unduh ulang next time
    throw new Error('Template gambar tidak valid / gagal diunduh')
  }
}

// Gambar teks ke template, kembalikan buffer JPEG
function draw(img, customText, hasRoboto) {
  const canvas = cv().createCanvas(img.width, img.height)
  const ctx = canvas.getContext('2d')
  ctx.drawImage(img, 0, 0)

  const cleanTop = customText.replace(/\?+$/, '')
  const topText = `${cleanTop.toUpperCase()}?`
  const topFontSize = cleanTop.length > 11 ? Math.max(48, Math.floor(88 * (11 / cleanTop.length))) : 88
  ctx.fillStyle = '#FFFFFF'
  ctx.strokeStyle = '#FFFFFF'
  ctx.lineWidth = 4
  ctx.font = `900 ${topFontSize}px sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.strokeText(topText, canvas.width / 2, 628, 760)
  ctx.fillText(topText, canvas.width / 2, 628, 760)

  const cleanSub = cleanTop.replace(/^main\s+/i, '')
  ctx.fillStyle = '#141414'
  ctx.fillRect(118, 1095, 880, 54)
  ctx.fillStyle = '#F1F1F1'
  ctx.font = `41px ${hasRoboto ? 'Roboto' : 'sans-serif'}`
  ctx.textAlign = 'left'
  ctx.textBaseline = 'middle'
  ctx.fillText(`Main ${cleanSub} ...`, 124, 1122, 860)

  return canvas.toBuffer('image/jpeg')
}

export default {
  name: 'ketagihan',
  category: 'maker',
  desc: 'Bikin meme "KETAGIHAN <teks>?" (maks 25 karakter)',

  async run({ sock, m, text, prefix, command, reply }) {
    const customText = String(text || '').trim()
    if (!customText) return reply(`Masukkan teksnya!\n\n*Contoh:*\n${prefix}${command} Angela`)
    if (customText.length > MAX_CHARS) return reply(`⚠️ Teks maksimal ${MAX_CHARS} karakter agar tetap rapi!`)

    const react = (e) => sock.sendMessage(m.chat, { react: { text: e, key: m.key } }).catch(() => {})
    react('⏳')
    try {
      const hasRoboto = await ensureFont()
      const img = await getTemplate()
      const image = draw(img, customText, hasRoboto)
      const title = customText.replace(/\?+$/, '').toUpperCase()
      await sock.sendMessage(m.chat, { image, caption: `✨ *KETAGIHAN ${title}?*` }, { quoted: m.msg })
      react('✅')
    } catch (e) {
      console.log('[KETAGIHAN]', e?.stack || e)
      react('❌')
      await reply(`⚠️ Gagal membuat gambar: ${e.message}`)
    }
  }
}
