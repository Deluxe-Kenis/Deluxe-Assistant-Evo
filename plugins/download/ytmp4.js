/* Downloader Haimiya — tampilan polos ala Haimiya */
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import dl from '../../lib/download/core.js'

const YT = /^https?:\/\/(www\.|m\.|music\.)?(youtube\.com|youtu\.be)\//i

export default {
  name: 'ytmp4',
  alias: ['ytv'],
  category: 'download',
  desc: 'Download video YouTube (mp4)',
  async run(ctx) {
    const { sock, m, reply, prefix, command } = ctx
    const url = dl.urlOf(ctx)
    if (!url || !YT.test(url)) return reply(`Cara pakai:\n*${prefix}${command}* <link youtube>`)
    await dl.react(sock, m, '⏳')
    try {
      // sumber Dino MD dulu, API bawaan sebagai cadangan
      const r = await require('../../lib/ytdino/ytdl2-legacy').ytdlLegacy(url, '720').catch((e) => ({ status: false, mess: e.message }))
      const file = r.status ? r.download : await dl.ytApi(url, false).catch((e) => { throw new Error(`${r.mess} | API: ${e.message}`) })
      await sock.sendMessage(m.chat, { video: { url: file }, mimetype: 'video/mp4' }, { quoted: m.msg })
      await dl.react(sock, m, '✅')
    } catch (e) {
      await dl.react(sock, m, '❌')
      reply(`Gagal: ${e.message}`)
    }
  }
}
