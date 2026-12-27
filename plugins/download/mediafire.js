/* Downloader Haimiya — tampilan polos ala Haimiya */
import dl from '../../lib/download/core.js'

export default {
  name: 'mediafire',
  alias: ['mf', 'mediafiredl'],
  category: 'download',
  desc: 'Download file dari MediaFire',
  async run(ctx) {
    const { sock, m, reply, prefix, command } = ctx
    const url = dl.urlOf(ctx)
    if (!url) return reply(`Cara pakai:\n*${prefix}${command}* <link mediafire>`)
    if (!/mediafire\.com/i.test(url)) return reply('Link harus dari MediaFire.')
    await dl.react(sock, m, '⏳')
    try {
      const r = await dl.mediafire(url)
      await reply(`*MediaFire*\nFile: ${r.fileName}${r.size ? `\nUkuran: ${r.size}` : ''}\n\nMengirim file...`)
      await sock.sendMessage(m.chat, { document: { url: r.url }, fileName: r.fileName, mimetype: r.mimetype }, { quoted: m.msg })
      await dl.react(sock, m, '✅')
    } catch (e) {
      await dl.react(sock, m, '❌')
      reply(`Gagal: ${e.message}`)
    }
  }
}
