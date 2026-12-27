// Fake profil Instagram — dipindah dari FURINA-MD (case fakeig), render di lib/canvas/_fakeig.cjs
import { createRequire } from 'module'
import { sockOf, react, send } from './_mock.mjs'
const { fakeigprofile } = createRequire(import.meta.url)('./_fakeig.cjs')

export default async function handler(m, ctx) {
  const sock = sockOf(ctx), { text, prefix, command, reply } = ctx
  const parts = String(text || '').split('|')
  if (parts.length < 5) {
    return reply(`📸 *Fake Instagram*\n\nFormat: ${prefix + command} Username | Postingan | Pengikut | Mengikuti | Bio\n\nContoh:\n${prefix + command} reze_id | 12 | 1.123 | 12 | Halo semua 💫\n\n(Foto profil diambil dari foto WhatsApp kamu)`)
  }
  const [username, postingan, pengikut, mengikuti] = parts.slice(0, 4).map(v => v.trim())
  const bio = parts.slice(4).join('|').trim()
  await react(sock, m, '⏳')
  try {
    let ppurl = 'https://telegra.ph/file/8313e97034c514fa6b2ac.png'
    try { ppurl = await sock.profilePictureUrl(m.sender, 'image') } catch {}
    const buf = await fakeigprofile({ ppurl, username, postingan, pengikut, mengikuti, bio })
    if (!buf) throw new Error('hasil gambar kosong')
    await send(sock, m, buf, '✅ Fake Instagram selesai')
    await react(sock, m, '✅')
  } catch (e) {
    console.error('[fakeig]', e); await react(sock, m, '❌')
    reply('❌ Gagal membuat profil IG: ' + e.message)
  }
}
