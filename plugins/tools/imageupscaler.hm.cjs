// cr: haimiya md saca
// tools/imageupscaler — .imageupscaler [2x|4x] : perjelas gambar (diadaptasi dari haimiyaai)
// API: global.api.haimiya.url / .key kalau diisi di settings.js; kalau kosong memakai bawaan dari script haimiyaai.
const __hm = require("../../haimiya/lib/adapter/e3.js")
const __meta = {
  "name": "imageupscaler",
  "command": ["imageupscaler", "upscaler"],
  "category": "tools",
  "desc": "Upscale gambar 2x/4x (AI)",
  "usage": ".imageupscaler [2x|4x] (kirim/reply gambar)",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "admin": false,
  "botAdmin": false,
  "cooldown": 15,
  "energi": 2,
  "needs": { "apikeys": [], "scrapers": [], "assets": [] }
}
const __vdir = require('path').join(__dirname, '../../haimiya/lib/ext/plugins/tools').split('\\').join('/')
module.exports = __hm.plugin("tools/imageupscaler", __meta, async function () {
  const __hmExports = {}
  const axios = require("axios")
  const pluginConfig = { name: "imageupscaler", category: "tools", isEnabled: true }

  async function uploadCDN(buffer, mimeType) {
    for (const url of ['https://cdn.yasha.web.id/api/upload']) {
      try {
        const r = await axios.post(url, { buffer: buffer.toString('base64'), mimeType }, { headers: { 'Content-Type': 'application/json' }, timeout: 20000 })
        if (r.data && r.data.url) return `https://cdn.yasha.web.id${r.data.url}`
      } catch (e) { console.log('[imageupscaler] upload CDN gagal:', e.message) }
    }
    return null
  }

  async function handler(m, { sock }) {
    const q = m.quoted ? m.quoted : m
    const mime = (q.msg || q).mimetype || q.mimetype || ''
    if (!/image/.test(mime)) {
      return m.reply(`📌 *Cara Pakai:*\nKirim atau reply gambar dengan caption *.imageupscaler* [2x/4x]\n\nContoh:\n• .imageupscaler\n• .imageupscaler 2x\n• .imageupscaler 4x`)
    }
    let scale = '4x'
    const t = String(m.text || '').trim().toLowerCase()
    if (t === '2' || t === '2x') scale = '2x'

    await sock.sendMessage(m.chat, { react: { text: '⏳', key: m.key } }).catch(() => {})
    try {
      const media = await q.download()
      if (!media) throw new Error('Gagal mengunduh gambar dari WhatsApp')
      const cdn = await uploadCDN(media, mime)
      const imageUrl = cdn || `data:${mime};base64,${media.toString('base64')}`

      const base = String((global.api && global.api.haimiya && global.api.haimiya.url) || 'https://api-haimiya.clutch.ai.id').replace(/\/$/, '')
      const key = (global.api && global.api.haimiya && global.api.haimiya.key) || 'alipaiapikeybaru'
      const apiUrl = `${base}/tools/imageupscaler?apikey=${encodeURIComponent(key)}&url=${encodeURIComponent(imageUrl)}&scale=${scale}&raw=true`

      const res = await axios.get(apiUrl, { responseType: 'arraybuffer', timeout: 90000 })
      if (String(res.headers['content-type'] || '').includes('application/json')) {
        const err = JSON.parse(Buffer.from(res.data).toString('utf-8'))
        throw new Error(err.error || 'Gagal memproses peningkatan resolusi gambar')
      }
      await sock.sendMessage(m.chat, { image: Buffer.from(res.data), caption: `> ◦ *Image Upscaler AI*\n\n🔍 *Skala:* ${scale}` }, { quoted: m })
      await sock.sendMessage(m.chat, { react: { text: '✅', key: m.key } }).catch(() => {})
    } catch (e) {
      await sock.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {})
      return m.reply(`❌ *Gagal upscale gambar:* ${e.message}`)
    }
  }

  Object.defineProperty(__hmExports, "config", { enumerable: true, get: () => pluginConfig })
  Object.defineProperty(__hmExports, "handler", { enumerable: true, get: () => handler })
  return __hmExports
})
