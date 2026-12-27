// cr: haimiya md saca
// ai/duckai — .duckai <prompt> : buat gambar dengan Duck AI (diadaptasi dari haimiyaai, khusus premium)
const __hm = require("../../haimiya/lib/adapter/e3.js")
const __meta = {
  "name": "duckai",
  "command": ["duckai"],
  "category": "ai",
  "desc": "Buat gambar dari teks (Duck AI)",
  "usage": ".duckai kucing terbang di angkasa",
  "owner": false,
  "group": false,
  "private": false,
  "premium": true,
  "admin": false,
  "botAdmin": false,
  "cooldown": 10,
  "energi": 1,
  "needs": { "apikeys": [], "scrapers": [], "assets": [] }
}
const __vdir = require('path').join(__dirname, '../../haimiya/lib/ext/plugins/ai').split('\\').join('/')
module.exports = __hm.plugin("ai/duckai", __meta, async function () {
  const __hmExports = {}
  const axios = require("axios")
  const pluginConfig = { name: "duckai", category: "ai", isPremium: true, isEnabled: true }

  async function handler(m, { sock }) {
    const text = (m.text || '').trim()
    if (!text) return m.reply(`📌 *Contoh penggunaan:*\n.duckai kucing terbang di angkasa`)

    await sock.sendMessage(m.chat, { react: { text: '🎨', key: m.key } }).catch(() => {})
    try {
      const apiUrl = `https://api.siputzx.my.id/api/ai/duckaiimage?prompt=${encodeURIComponent(text)}`
      const { data } = await axios.get(apiUrl, { timeout: 60000 })
      if (!data?.status || !data?.data?.url) throw new Error('Gagal mendapatkan gambar')

      const { url, width = 1024, height = 1536 } = data.data
      await sock.sendMessage(m.chat, {
        image: { url },
        caption: `✅ *Gambar Berhasil Dibuat*\n\n📝 *Prompt:* ${text}\n📐 *Ukuran:* ${width}x${height}`
      }, { quoted: m })
      await sock.sendMessage(m.chat, { react: { text: '✅', key: m.key } }).catch(() => {})
    } catch (e) {
      console.error('[DUCKAI ERROR]', e.message || e)
      await sock.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {})
      if (e.response?.status === 404) return m.reply('❌ API tidak ditemukan!')
      if (e.code === 'ECONNABORTED') return m.reply('⏱️ Timeout, coba lagi nanti!')
      return m.reply(`❌ Gagal: ${e.message}`)
    }
  }

  Object.defineProperty(__hmExports, "config", { enumerable: true, get: () => pluginConfig })
  Object.defineProperty(__hmExports, "handler", { enumerable: true, get: () => handler })
  return __hmExports
})
