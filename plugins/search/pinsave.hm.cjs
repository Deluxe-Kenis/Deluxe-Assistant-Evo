// cr: haimiya md saca
// .pinsave <link gambar pinimg> — kirim gambar Pinterest (resolusi asli bila ada). Dipakai tombol ⬇️ di kartu .pinz.
'use strict'
const UA = 'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36'
const isPin = (u) => /^https?:\/\/[^/\s]*pinimg\.com\//i.test(u)

async function grab(url) {
  const r = await fetch(url, { headers: { 'User-Agent': UA, Referer: 'https://www.pinterest.com/' }, signal: AbortSignal.timeout(20000) })
  if (!r.ok) return null
  const mime = String(r.headers.get('content-type') || '').split(';')[0]
  if (!mime.startsWith('image/')) return null
  const buf = Buffer.from(await r.arrayBuffer())
  return buf.length && buf.length <= 15 * 1024 * 1024 ? { buf, mime } : null
}

module.exports = {
  name: 'pinsave',
  command: ['pinsave'],
  category: 'search',
  emoji: '⬇️',
  desc: 'Simpan gambar Pinterest dari link pinimg (resolusi asli)',
  usage: 'pinsave <link gambar pinimg.com>',
  selfReact: true,
  run: async (ctx) => {
    const { sock, msg, from, prefix } = ctx
    const reply = (t) => (typeof ctx.reply === 'function' ? ctx.reply(t) : sock.sendMessage(from, { text: t }, { quoted: msg }))
    const url = String(ctx.text || '').trim().split(/\s+/)[0]
    if (!url) return reply(`Contoh:\n${prefix || '.'}pinsave https://i.pinimg.com/originals/...\n\nTombol ⬇️ di kartu ${prefix || '.'}pinz menyalin perintah ini.`)
    if (!isPin(url)) return reply('✗ Hanya link gambar dari pinimg.com yang didukung.')
    try {
      const orig = url.replace(/\/\d+x\//, '/originals/')
      const got = (await grab(orig).catch(() => null)) || (await grab(url))
      if (!got) return reply('✗ Gambar tidak bisa diunduh.')
      await sock.sendMessage(from, { image: got.buf, caption: '📌 Disimpan dari Pinterest' }, { quoted: msg })
    } catch (e) {
      console.error('[PINSAVE]', e)
      await reply('✗ Gagal: ' + e.message)
    }
  }
}
