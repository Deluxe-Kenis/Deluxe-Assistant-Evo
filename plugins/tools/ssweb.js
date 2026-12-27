// cr: Haimiya MD — .ssweb <url> [full] : screenshot website (thum.io, tanpa API key)
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
export default {
  platform: 'whatsapp',
  name: 'ssweb',
  alias: ['ss', 'screenshot'],
  category: 'tools',
  limit: true,
  desc: 'Screenshot website (.ssweb <url> [full])',

  async run({ sock, m, args, reply, prefix, command, isOwner, isPremium }) {
    const cancel = (t) => { require('../../lib/limit').refund([m.sender, ...m.altIds], isOwner || isPremium); return reply(t) }
    let url = (args.find((a) => !/^full$/i.test(a)) || '').trim()
    if (!url) return cancel(`Contoh: ${prefix}${command} https://example.com\nTambah *full* untuk halaman penuh.`)
    if (!/^https?:\/\//i.test(url)) url = 'https://' + url
    let host
    try { host = new URL(url).hostname } catch { return cancel('❌ URL tidak valid.') }
    if (!host.includes('.') || /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)) return cancel('❌ URL tidak valid.')
    const full = args.some((a) => /^full$/i.test(a))
    await sock.sendMessage(m.chat, { react: { text: '⏳', key: m.key } }).catch(() => {})
    try {
      const api = `https://image.thum.io/get/width/1280/${full ? 'fullpage/' : 'crop/800/'}noanimate/${url}`
      const r = await fetch(api, { signal: AbortSignal.timeout(60000) })
      if (!r.ok) throw new Error(`HTTP ${r.status}`)
      const buf = Buffer.from(await r.arrayBuffer())
      if (buf.length < 1500) throw new Error('hasil kosong')
      await sock.sendMessage(m.chat, { image: buf, caption: `🖼️ ${url}${full ? ' (halaman penuh)' : ''}` }, { quoted: m })
    } catch (e) {
      console.error('[ssweb]', e.message)
      return cancel('❌ Gagal screenshot, situs tidak bisa dijangkau atau layanan sedang sibuk.')
    }
  }
}
