/* Downloader Haimiya — tampilan polos ala Haimiya */
import dl from '../../lib/download/core.js'

const YT = /^https?:\/\/(www\.|m\.|music\.)?(youtube\.com|youtu\.be)\//i

export default {
  name: 'savetube',
  alias: ['ytsave', 'ytshortdown'],
  category: 'download',
  desc: 'YouTube/Shorts pilih kualitas: .savetube <link> [audio|720|1080]',
  async run(ctx) {
    const { sock, m, reply, prefix, command, args } = ctx
    const url = dl.urlOf(ctx)
    const rest = args.filter((a) => a !== url).map((a) => a.toLowerCase().replace(/^--?/, '').replace(/p$/, ''))
    const audio = rest.some((a) => a === 'audio' || a === 'mp3')
    const quality = rest.find((a) => /^\d{3,4}$/.test(a))
    if (!url || !YT.test(url)) {
      return reply(`Cara pakai:\n*${prefix}${command}* <link youtube> [audio|720|1080]\n\nContoh:\n${prefix}${command} https://youtu.be/xxxx 1080`)
    }
    await dl.react(sock, m, '⏳')
    try {
      const r = await dl.savetube(url, { host: command === 'ytshortdown' ? 'ytshortdown' : 'savetube', audio, quality })
      if (r.audio) {
        await sock.sendMessage(m.chat, { audio: { url: r.url }, mimetype: 'audio/mpeg', fileName: `${String(r.title || 'audio').slice(0, 60)}.mp3` }, { quoted: m.msg })
      } else {
        const cap = `*${String(r.title || 'YouTube').slice(0, 120)}*\nDurasi: ${r.duration || '-'} • ${r.quality}p` + (r.qualities.length ? `\nKualitas lain: ${r.qualities.join(', ')}p` : '')
        await sock.sendMessage(m.chat, { video: { url: r.url }, mimetype: 'video/mp4', caption: cap }, { quoted: m.msg })
      }
      await dl.react(sock, m, '✅')
    } catch (e) {
      await dl.react(sock, m, '❌')
      reply(`Gagal: ${e.message}`)
    }
  }
}
