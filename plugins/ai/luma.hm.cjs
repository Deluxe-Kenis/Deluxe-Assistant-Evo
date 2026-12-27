// cr: haimiya md saca
// ai/luma — .luma (kirim/reply gambar) : ubah gambar jadi video (Luma AI). Diadaptasi dari haimiyaai, khusus premium.
const __hm = require("../../haimiya/lib/adapter/e3.js")
const __meta = {
  "name": "luma",
  "command": ["luma", "lumavideo", "lumaai"],
  "category": "ai",
  "desc": "Ubah gambar jadi video (Luma AI)",
  "usage": ".luma (kirim/reply gambar)",
  "owner": false,
  "group": false,
  "private": false,
  "premium": true,
  "admin": false,
  "botAdmin": false,
  "cooldown": 15,
  "energi": 1,
  "needs": { "apikeys": [], "scrapers": [], "assets": [] }
}
const __vdir = require('path').join(__dirname, '../../haimiya/lib/ext/plugins/ai').split('\\').join('/')
module.exports = __hm.plugin("ai/luma", __meta, async function () {
  const __hmExports = {}
  const pluginConfig = { name: "luma", category: "ai", isPremium: true, isEnabled: true }

  async function handler(m, { sock }) {
    const q = m.quoted ? m.quoted : m
    const mime = (q.msg || q).mimetype || q.mimetype || ''
    if (!String(mime).startsWith('image/')) return m.reply(`⚠️ Kirim atau balas gambar dengan perintah \`${m.prefix || '.'}luma\``)

    await m.reply('⏳ Sedang memproses gambar menjadi video (Luma AI)...')
    try {
      const media = await q.download()
      if (!media) throw new Error('Gagal mengunduh gambar.')
      const result = await require('../../haimiya/lib/lumaai.js').luma(media)

      const url = result?.video?.url || (typeof result?.video === 'string' ? result.video : null)
      const buf = result?.video?.buffer && Buffer.isBuffer(result.video.buffer) ? result.video.buffer : null
      const caption = '✨ *LUMA AI SUCCESS* ✨\n\n> Video berhasil dibuat dari gambar!'
      if (buf) return sock.sendMessage(m.chat, { video: buf, caption, mimetype: 'video/mp4' }, { quoted: m })
      if (url) return sock.sendMessage(m.chat, { video: { url }, caption, mimetype: 'video/mp4' }, { quoted: m })
      return m.reply('❌ Gagal dapat link video dari API.')
    } catch (err) {
      console.error('[LUMA ERROR]', err.message || err)
      return m.reply(`❌ Terjadi kesalahan saat memproses video Luma.\n\n> ${err.message}\n> Coba lagi nanti ya.`)
    }
  }

  Object.defineProperty(__hmExports, "config", { enumerable: true, get: () => pluginConfig })
  Object.defineProperty(__hmExports, "handler", { enumerable: true, get: () => handler })
  return __hmExports
})
