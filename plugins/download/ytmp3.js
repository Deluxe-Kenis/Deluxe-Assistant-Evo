/* Downloader Haimiya — tampilan polos ala Haimiya */
import dl from '../../lib/download/core.js'
import _m100 from '../../lib/play2-scraper.js'
const { downloadTrackAudio } = _m100

const YT = /^https?:\/\/(www\.|m\.|music\.)?(youtube\.com|youtu\.be)\//i

export default {
  name: 'ytmp3',
  alias: ['yta'],
  category: 'download',
  desc: 'Download audio YouTube (mp3)',
  async run(ctx) {
    const { sock, m, reply, prefix, command } = ctx
    const url = dl.urlOf(ctx)
    if (!url || !YT.test(url)) return reply(`Cara pakai:\n*${prefix}${command}* <link youtube>`)
    await dl.react(sock, m, '⏳')
    try {
      const { buffer, ext } = await downloadTrackAudio({ url })
      await sock.sendMessage(m.chat, { audio: buffer, mimetype: ext === 'mp3' ? 'audio/mpeg' : ext === 'm4a' ? 'audio/mp4' : `audio/${ext}` }, { quoted: m.msg })
      await dl.react(sock, m, '✅')
    } catch (e) {
      await dl.react(sock, m, '❌')
      reply(`Gagal: ${e.message}`)
    }
  }
}
