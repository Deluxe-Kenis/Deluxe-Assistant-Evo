// .play <judul> — cari lagu di YouTube lalu pilih Music (ytmp3) atau Video (ytmp4). Diambil dari fitur play Haimiya AI.
import yts from 'yt-search'
import panel from '../../lib/flowpanel.js'
import dl from '../../lib/download/core.js'

const short = (t) => { const s = String(t || 'Tanpa Judul').replace(/\s+/g, ' ').trim(); return s.length > 55 ? s.slice(0, 55) + '…' : s }

export default {
  name: 'play',
  category: 'download',
  limit: true,
  desc: 'Cari lagu/video YouTube, pilih Music atau Video',

  async run(ctx) {
    const { sock, m, text, reply, prefix, command } = ctx
    const q = String(text || '').trim()
    if (!q) return reply(`Contoh: *${prefix}${command} melukis senja*`)
    await dl.react(sock, m, '⏳')
    try {
      const videos = ((await yts(q)).videos || []).slice(0, 10)
      const v = videos[0]
      if (!v) throw new Error(`"${q}" tidak ditemukan.`)
      const info = `*PLAY YOUTUBE*\n\nJudul: *${v.title}*\nChannel: ${v.author?.name || '-'}\nDurasi: ${v.timestamp || '-'}\nViews: ${Number(v.views || 0).toLocaleString('id-ID')}\nUpload: ${v.ago || '-'}`
      const rows = (cmd) => videos.map((x, i) => ({ title: `${i + 1}. ${short(x.title)}`, description: `${x.timestamp || '-'} • ${x.author?.name || 'YouTube'}`, id: `${prefix}${cmd} ${x.url}` }))
      await sock.sendMessage(m.chat, { image: { url: v.thumbnail }, caption: info }, { quoted: m.msg }).catch(() => reply(info))
      await panel.send(ctx, {
        // teks ini juga dipakai kalau tombol dimatikan / gagal terkirim
        text: `Pilih Music atau Video:\n🎵 ${prefix}ytmp3 ${v.url}\n🎥 ${prefix}ytmp4 ${v.url}`,
        list: { title: '🎵 Music / 🎥 Video', sections: [{ title: 'Music (MP3)', rows: rows('ytmp3') }, { title: 'Video (MP4)', rows: rows('ytmp4') }] }
      })
      await dl.react(sock, m, '✅')
    } catch (e) {
      await dl.react(sock, m, '❌')
      reply(`Gagal: ${e.message}`)
    }
  }
}
