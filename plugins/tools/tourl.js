// cr: Haimiya MD — .tourl : reply / kirim foto, video, audio, dokumen -> link publik (catbox, cadangan uguu)
import _m269 from '../../lib/basic/media.js'
const { mediaOf } = _m269

const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'video/mp4': 'mp4', 'audio/mpeg': 'mp3', 'audio/ogg': 'ogg', 'application/pdf': 'pdf' }

async function catbox(buf, name, mime) {
  const f = new FormData()
  f.append('reqtype', 'fileupload')
  f.append('fileToUpload', new Blob([buf], { type: mime }), name)
  const r = await fetch('https://catbox.moe/user/api.php', { method: 'POST', body: f, signal: AbortSignal.timeout(90000) })
  const t = (await r.text()).trim()
  if (!r.ok || !/^https?:\/\//.test(t)) throw new Error(t.slice(0, 80) || `HTTP ${r.status}`)
  return t
}
async function uguu(buf, name, mime) {
  const f = new FormData()
  f.append('files[]', new Blob([buf], { type: mime }), name)
  const r = await fetch('https://uguu.se/upload', { method: 'POST', body: f, signal: AbortSignal.timeout(90000) })
  const j = await r.json()
  const url = j?.files?.[0]?.url
  if (!url) throw new Error('uguu gagal')
  return url
}

export default {
  platform: 'whatsapp',
  name: 'tourl',
  alias: ['upload', 'tolink'],
  category: 'tools',
  desc: 'Ubah media jadi link publik (.tourl, reply media)',

  async run({ sock, m, reply, prefix, command }) {
    const media = mediaOf(m)
    if (!media) return reply(`Reply atau kirim media dengan caption ${prefix}${command}`)
    if (media.size > 100 * 1024 * 1024) return reply('❌ File terlalu besar (maks 100MB).')
    await sock.sendMessage(m.chat, { react: { text: '⏳', key: m.key } }).catch(() => {})
    try {
      const buf = await media.download()
      const ext = EXT[media.mime] || media.mime.split('/')[1]?.split(';')[0] || 'bin'
      const name = `reze-${Date.now()}.${ext}`
      let url, via = 'catbox'
      try { url = await catbox(buf, name, media.mime) } catch (e) { via = 'uguu'; url = await uguu(buf, name, media.mime) }
      const kb = (buf.length / 1024).toFixed(1)
      return reply(`✅ *Upload berhasil*\n\n🔗 ${url}\n📦 ${kb} KB\n☁️ ${via}${via === 'uguu' ? ' (hapus otomatis ±3 jam)' : ''}`)
    } catch (e) {
      console.error('[tourl]', e.message)
      return reply('❌ Gagal upload, semua server sedang bermasalah. Coba lagi nanti.')
    }
  }
}
