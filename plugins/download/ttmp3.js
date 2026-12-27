/* Downloader Haimiya — tampilan polos ala Haimiya */
import dl from '../../lib/download/core.js'

export default {
  name: 'ttmp3',
  alias: ['ttmusic', 'tiktokmusic'],
  category: 'download',
  desc: 'Ambil audio TikTok (link atau kata kunci)',
  async run(ctx) {
    const { sock, m, reply, prefix, command, text } = ctx
    const input = dl.urlOf(ctx) || text
    if (!input) return reply(`Cara pakai:\n*${prefix}${command}* <link tiktok / kata kunci>`)
    await dl.react(sock, m, '⏳')
    try {
      const r = await dl.tiktok(input, !/^https?:\/\//i.test(input))
      if (!r.music) throw new Error('Audio TikTok tidak ditemukan')
      await sock.sendMessage(m.chat, { audio: { url: r.music }, mimetype: 'audio/mpeg', fileName: `${(r.title || 'tiktok').slice(0, 60)}.mp3` }, { quoted: m.msg })
      await reply(`*TikTok Music*\nJudul: ${r.title.slice(0, 80) || '-'}\nUploader: ${r.author}\nDurasi: ${dl.mmss(r.duration)}`)
      await dl.react(sock, m, '✅')
    } catch (e) {
      await dl.react(sock, m, '❌')
      reply(`Gagal: ${e.message}`)
    }
  }
}
