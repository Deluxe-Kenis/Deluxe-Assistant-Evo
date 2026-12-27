/* Downloader Haimiya — tampilan polos ala Haimiya */
import dl from '../../lib/download/core.js'

export default {
  name: 'facebook',
  alias: ['fb', 'fbdl', 'facebookdl'],
  category: 'download',
  desc: 'Download video Facebook',
  async run(ctx) {
    const { sock, m, reply, prefix, command } = ctx
    const url = dl.urlOf(ctx)
    if (!url) return reply(`Cara pakai:\n*${prefix}${command}* <link facebook>`)
    if (!/facebook\.com|fb\.watch|fb\.com/i.test(url)) return reply('Link harus dari Facebook.')
    await dl.react(sock, m, '⏳')
    try {
      const r = await dl.facebook(url)
      const cap = `*Facebook*\nJudul: ${r.title}\nKualitas: ${(r.quality || 'normal').toUpperCase()}${r.size ? `\nUkuran: ${r.size}` : ''}`
      await sock.sendMessage(m.chat, { video: { url: r.url }, caption: cap }, { quoted: m.msg })
      await dl.react(sock, m, '✅')
    } catch (e) {
      await dl.react(sock, m, '❌')
      reply(`Gagal: ${e.message}`)
    }
  }
}
