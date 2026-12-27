/*
 * Plugin : canvaskata — canvas "Kata Timothy" (headline + deskripsi di atas template)
 * Pakai  : .canvaskata <judul>|<deskripsi>   (atau reply teks lalu .canvaskata)
 * Sumber : dipindah dari Rzplus (lib/rzplus/lib/canvas-kataTimothy.js, lib oleh Razeerh).
 *          Render lokal, template & font ter-embed di lib/canvas-kataTimothy.js.
 * Ketergantungan: @napi-rs/canvas
 */
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import path from 'path'
const { generate } = require(path.join(__dirname, '../../lib/canvas/kataTimothy.js'))

export default {
  name: 'canvaskata',
  alias: ['katatimothy', 'ckata'],
  category: 'maker',
  desc: 'Canvas kata Timothy: judul|deskripsi di atas template',

  async run({ m, sock, text, reply, prefix }) {
    const quoted = m.quoted?.message
    const q = String(text || quoted?.conversation || quoted?.extendedTextMessage?.text || '').trim()

    if (!q) {
      return reply(
        `❌ *Format Salah!*\n\n` +
        `Contoh:\n` +
        `> ${prefix}canvaskata lu gak capek hidup begitu?|Hidup Cuma Sekali, Jangan Jadi Pecundang\n\n` +
        `📌 Sebelum \`|\` = judul (headline)\n` +
        `📌 Sesudah \`|\` = deskripsi (opsional)`
      )
    }

    const i = q.indexOf('|')
    const headline = (i !== -1 ? q.slice(0, i) : q).trim()
    const description = i !== -1 ? q.slice(i + 1).trim() : ''
    if (!headline) return reply('❌ Judul (headline) tidak boleh kosong.')

    const react = (e) => sock.sendMessage(m.chat, { react: { text: e, key: m.key } }).catch(() => {})
    try {
      await react('⏳')
      const buffer = await generate(headline, description)
      await sock.sendMessage(
        m.chat,
        { image: buffer, mimetype: 'image/png', caption: `🖼️ *Canvas Kata*\n📌 ${headline}${description ? `\n📝 ${description}` : ''}` },
        { quoted: m.msg }
      )
      await react('✅')
    } catch (e) {
      console.error('[canvaskata]', e)
      await react('❌')
      await reply('❌ Gagal generate canvas: ' + e.message)
    }
  }
}
