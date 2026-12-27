// cr: haimiya md saca
// .web2zip — salin website jadi file ZIP lewat API izzxd (GET /api/tools/web2zip, output=zip).
// Kunci: global.izzxdkey di settings.js.
'use strict'
const izz = require('../../haimiya/lib/izzxd')

module.exports = {
  name: 'web2zip',
  command: ['web2zip', 'saveweb2zip'],
  category: 'tools',
  desc: 'Salin website menjadi file ZIP (API izzxd)',
  usage: '<url>',
  cooldown: 30,
  run: async ({ sock, msg, from, text, prefix, command, react, reply }) => {
    const p = prefix || '.'
    const input = String(text || '').trim().split(/\s+/)[0]
    if (!input) return reply(`🌐 *WEB2ZIP*\n\nKirim link website yang mau dicopy.\n\nContoh:\n${p}${command} https://example.com`)
    const url = /^https?:\/\//i.test(input) ? input : 'https://' + input
    try {
      react?.('⏳')
      const r = await izz.call('/api/tools/web2zip', { url, output: 'zip' })
      let buffer = null
      if (!r.json && r.buffer.length > 100) buffer = r.buffer
      else if (r.url) buffer = await izz.download(r.url)
      if (!buffer) throw new Error(izz.toText(r.json) || 'API tidak mengembalikan file ZIP.')
      const safeName = url.replace(/^https?:\/\//i, '').replace(/[^a-z0-9._-]+/gi, '_').slice(0, 80) || 'website'
      await sock.sendMessage(from, {
        document: buffer,
        mimetype: 'application/zip',
        fileName: `${safeName}.zip`,
        caption: `╭───┈ *WEB CLONER* ┈───\n│ 🌐 *URL:* ${url}\n│ 💾 *Ukuran:* ${(buffer.length / 1048576).toFixed(2)} MB\n│ ✅ *Status:* Berhasil\n╰─────────────────────`
      }, { quoted: msg })
      react?.('✅')
    } catch (e) {
      console.error('[WEB2ZIP]', izz.errMessage(e))
      react?.('❌')
      return reply(`❌ Gagal menyalin website: ${izz.errMessage(e)}`)
    }
  }
}
