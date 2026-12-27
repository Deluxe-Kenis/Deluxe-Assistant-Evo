// cr: Haimiya MD — .tomediafire : reply / kirim media (atau tulis URL file) -> diunggah ke MediaFire
//   Upload langsung lewat login akun MediaFire (lib/mediafire-direct.js), tanpa API pihak ketiga
//   .tomediafire            (reply foto/video/audio/dokumen)
//   .tomediafire <url>      (URL file langsung)
// Akun: global.mediafireEmail / global.mediafirePass di settings.js (pakai akun khusus bot)
import _m1 from '../basic/media.js'
const { mediaOf } = _m1
import config from '../config.js'
import direct from '../mediafire-direct.js'

const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'video/mp4': 'mp4', 'audio/mpeg': 'mp3', 'audio/ogg': 'ogg', 'application/pdf': 'pdf' }
const MAX = 100 * 1024 * 1024

async function viaDirect(buf, name, mime) {
  const email = String(config.get('mediafireEmail') || process.env.MEDIAFIRE_EMAIL || '')
  const pass = String(config.get('mediafirePass') || process.env.MEDIAFIRE_PASS || '')
  const { link } = await direct.upload({ email, pass, buf, name, mime })
  return link
}

async function fetchUrl(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(120000) })
  if (!r.ok) throw new Error(`Gagal unduh URL (HTTP ${r.status})`)
  const len = Number(r.headers.get('content-length') || 0)
  if (len > MAX) throw new Error('File terlalu besar (maks 100MB).')
  const buf = Buffer.from(await r.arrayBuffer())
  if (buf.length > MAX) throw new Error('File terlalu besar (maks 100MB).')
  const mime = (r.headers.get('content-type') || 'application/octet-stream').split(';')[0]
  let name = ''
  try { name = decodeURIComponent(new URL(url).pathname.split('/').pop() || '') } catch {}
  if (!name || !name.includes('.')) name = `reze-${Date.now()}.${EXT[mime] || mime.split('/')[1] || 'bin'}`
  return { buf, mime, name }
}

const _exports = {
  platform: 'whatsapp',
  name: 'tomediafire',
  alias: ['tomf', 'mfupload', 'uploadmediafire'],
  category: 'tools',
  desc: 'Upload media/file ke MediaFire (.tomediafire, reply media atau URL)',

  async run({ sock, m, args, reply, prefix, command }) {
    const media = mediaOf(m)
    const given = String(args[0] || '').trim()
    if (!media && !/^https?:\/\//i.test(given)) return reply(`Reply atau kirim media dengan caption ${prefix}${command}\natau: ${prefix}${command} https://url-file`)
    if (media && media.size > MAX) return reply('❌ File terlalu besar (maks 100MB).')
    await sock.sendMessage(m.chat, { react: { text: '⏳', key: m.key } }).catch(() => {})
    try {
      // siapkan file (buffer dimuat hanya kalau perlu)
      let buf = null, name = '', mime = ''
      const load = async () => {
        if (buf) return
        if (media) {
          buf = await media.download()
          mime = media.mime
          name = `reze-${Date.now()}.${EXT[mime] || mime.split('/')[1]?.split(';')[0] || 'bin'}`
        } else {
          ({ buf, mime, name } = await fetchUrl(given))
        }
      }

      await load()
      const link = await viaDirect(buf, name, mime)
      const kb = `\n📦 ${(buf.length / 1024).toFixed(1)} KB`
      await sock.sendMessage(m.chat, { react: { text: '✅', key: m.key } }).catch(() => {})
      return reply(`✅ *Upload MediaFire berhasil*\n\n🔗 ${link}${kb}`)
    } catch (e) {
      console.error('[tomediafire]', e.message)
      await sock.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {})
      return reply(`❌ Gagal upload ke MediaFire.\n${e.message}`)
    }
  }
}

export default _exports
export { _exports as 'module.exports' }
