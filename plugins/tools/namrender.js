import { renderWeb, validShareUrl } from '../../lib/amweb.js'

export default {
  name: 'namrender',
  alias: ['namdl'],
  category: 'generator',
  desc: 'Render preset Alight Motion lewat runtime web (tanpa libEGL)',
  platform: 'whatsapp',
  async run(ctx) {
    const { sock, m, text = '', prefix = '.', reply } = ctx
    const url = String(text).match(/https?:\/\/\S+/i)?.[0]
    if (!url || !validShareUrl(url)) return reply(`Contoh: ${prefix}namrender https://alightcreative.com/am/share/...`)
    const res = Number(String(text).replace(url, '').match(/\b(270|320|360|480|540|720)p?\b/i)?.[1] || 720)
    await reply(`⏳ Merender preset lewat runtime web (${res}p)...`)
    try {
      const video = await renderWeb(url, { resolution: res })
      return await sock.sendMessage(m.chat, { video, mimetype: 'video/mp4', caption: `✅ Render selesai (${res}p)` }, { quoted: m.msg })
    } catch (e) {
      console.error('[namrender]', e?.stack || e)
      return reply(`Gagal render: ${e.message.slice(0, 500)}`)
    }
  }
}
