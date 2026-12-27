/* Downloader Haimiya — tampilan polos ala Haimiya */
import dl from '../../lib/download/core.js'

export default {
  name: 'pindl',
  alias: ['pinterestdl', 'pin'],
  category: 'download',
  desc: 'Download foto/video Pinterest dari link',
  async run(ctx) {
    const { sock, m, reply, prefix, command } = ctx
    const url = dl.urlOf(ctx)
    if (!url) return reply(`Cara pakai:\n*${prefix}${command}* <link pinterest>`)
    await dl.react(sock, m, '⏳')
    try {
      const r = await dl.pinterest(url)
      const caption = r.title ? `*Pinterest*\n${r.title}` : '*Pinterest*'
      await sock.sendMessage(m.chat, { [r.type]: { url: r.url }, caption }, { quoted: m.msg })
      await dl.react(sock, m, '✅')
    } catch (e) {
      await dl.react(sock, m, '❌')
      reply(`Gagal: ${e.message}`)
    }
  }
}
