/* Downloader Haimiya — tampilan polos ala Haimiya */
import dl from '../../lib/download/core.js'

export default {
  name: 'tiktok',
  alias: ['tt', 'tiktokdl'],
  category: 'download',
  desc: 'Download video/slide TikTok tanpa watermark',
  async run(ctx) {
    const { sock, m, reply, prefix, command } = ctx
    const url = dl.urlOf(ctx)
    if (!url) return reply(`Cara pakai:\n*${prefix}${command}* <link tiktok>`)
    await dl.react(sock, m, '⏳')
    try {
      const r = await dl.tiktok(url)
      const caption = `*TikTok*\nAuthor: ${r.author}\nJudul: ${r.title.slice(0, 120) || '-'}\n` +
        `Views ${dl.fmt(r.stats.views)} • Like ${dl.fmt(r.stats.likes)} • Komen ${dl.fmt(r.stats.comments)}\n\nAmbil musiknya: *${prefix}ttmp3 ${url}*`
      if (r.isSlide) {
        for (let i = 0; i < r.images.length; i++) {
          await sock.sendMessage(m.chat, { image: { url: r.images[i] }, caption: i === 0 ? caption : '' }, { quoted: m.msg })
        }
      } else {
        await sock.sendMessage(m.chat, { video: { url: r.video }, caption }, { quoted: m.msg })
      }
      await dl.react(sock, m, '✅')
    } catch (e) {
      await dl.react(sock, m, '❌')
      reply(`Gagal: ${e.message}`)
    }
  }
}
