/* Downloader Haimiya — tampilan polos ala Haimiya */
import dl from '../../lib/download/core.js'

export default {
  name: 'instagram',
  alias: ['ig', 'igdl', 'instagramdl'],
  category: 'download',
  desc: 'Download foto/video/reel Instagram',
  async run(ctx) {
    const { sock, m, reply, prefix, command } = ctx
    const url = dl.urlOf(ctx)
    if (!url) return reply(`Cara pakai:\n*${prefix}${command}* <link instagram>`)
    if (!/instagram\.com/i.test(url)) return reply('Link harus dari Instagram.')
    await dl.react(sock, m, '⏳')
    try {
      const r = await dl.instagram(url)
      const cap = `*Instagram*\nAkun: ${r.author}${r.caption ? `\n${r.caption.slice(0, 300)}` : ''}`
      for (let i = 0; i < r.media.length; i++) {
        const it = r.media[i]
        await sock.sendMessage(m.chat, { [it.type]: { url: it.url }, caption: i === 0 ? cap : '' }, { quoted: m.msg })
      }
      await dl.react(sock, m, '✅')
    } catch (e) {
      await dl.react(sock, m, '❌')
      reply(`Gagal: ${e.message}`)
    }
  }
}
