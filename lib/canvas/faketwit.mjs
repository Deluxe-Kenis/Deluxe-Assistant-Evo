// Fake tweet — dipindah dari FURINA-MD (lib/faketwit.js). Render lewat API anabot.my.id (butuh internet & API itu hidup).
import { sockOf, react, imageFrom, getBuf } from './_mock.mjs'

async function catbox(buf) {
  const f = new FormData()
  f.append('reqtype', 'fileupload')
  f.append('fileToUpload', new Blob([buf], { type: 'image/jpeg' }), 'avatar.jpg')
  const r = await fetch('https://catbox.moe/user/api.php', { method: 'POST', body: f, signal: AbortSignal.timeout(60000) })
  const t = (await r.text()).trim()
  if (!/^https?:\/\//.test(t)) throw new Error('upload avatar gagal')
  return t
}

export default async function handler(m, ctx) {
  const sock = sockOf(ctx), { text, prefix, command, reply } = ctx
  const raw = String(text || '')
  if (!raw.includes('|')) {
    return reply(`🐦 *Fake Tweet*\n\n1. Reply/kirim gambar untuk avatar (opsional)\n2. Format:\n${prefix + command} displayName|username|komentar|verified|tanggal|likes|retweets|comments|bookmarks|views|tema\n\nContoh:\n${prefix + command} Reze_ID|reze|Halo dunia|true|2026-12-20|123|45|67|8|900|light\n\nTema: light / dark`)
  }
  let [displayName, username, comment, verified, date, likes, retweets, comments, bookmarks, views, theme] = raw.split('|').map(s => s.trim())
  displayName ||= 'Anonymous'; username ||= 'anonymous'; comment ||= '-'
  verified = verified ? verified.toLowerCase() === 'true' : true
  date ||= new Date().toISOString().split('T')[0]
  likes ||= 0; retweets ||= 0; comments ||= 0; bookmarks ||= 0; views ||= 0; theme ||= 'light'
  await react(sock, m, '⏳')
  try {
    let avatar = 'https://upload.wikimedia.org/wikipedia/commons/8/8d/President_Barack_Obama.jpg'
    const foto = await imageFrom(m)
    if (foto) avatar = await catbox(foto)
    const qs = new URLSearchParams({ displayName, username, avatar, comment, verified: String(verified), date, likes, retweets, comments, bookmarks, views, theme, apikey: 'freeApikey' })
    const img = await getBuf(`https://anabot.my.id/api/maker/twitter?${qs}`)
    await sock.sendMessage(m.chat, { image: img, caption: `✅ *Fake Tweet berhasil dibuat!*\n\n• ${displayName} (@${username})\n• ${comment}` }, { quoted: m })
    await react(sock, m, '✅')
  } catch (e) {
    console.error('[faketwit]', e); await react(sock, m, '❌')
    reply('❌ Terjadi kesalahan: ' + e.message)
  }
}
