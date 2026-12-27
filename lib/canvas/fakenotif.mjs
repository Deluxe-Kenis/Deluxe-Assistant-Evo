// Fake notifikasi WhatsApp — dipindah dari FURINA-MD (case fakenotif), render di lib/canvas/_fakenotif.cjs
import { createRequire } from 'module'
import { sockOf, react, send } from './_mock.mjs'
const { fakenotifwa } = createRequire(import.meta.url)('./_fakenotif.cjs')

const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']

export default async function handler(m, ctx) {
  const sock = sockOf(ctx), { text, prefix, command, reply } = ctx
  const parts = String(text || '').split('|')
  if (parts.length < 2 || !parts[0].trim() || !parts.slice(1).join('|').trim()) {
    return reply(`🔔 *Fake Notif WhatsApp*\n\nFormat: ${prefix + command} Nama Pengirim | Isi pesan\n\nContoh:\n${prefix + command} Teman | ayok mabar malam ini`)
  }
  const username = parts[0].trim(), chat = parts.slice(1).join('|').trim()
  await react(sock, m, '⏳')
  try {
    let ppurl = 'https://telegra.ph/file/8313e97034c514fa6b2ac.png'
    try { ppurl = await sock.profilePictureUrl(m.sender, 'image') } catch {}
    const dt = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }))
    const tanggal = `${HARI[dt.getDay()]}, ${dt.getDate()} ${BULAN[dt.getMonth()]}`
    const jam = `${String(dt.getHours()).padStart(2, '0')}.${String(dt.getMinutes()).padStart(2, '0')}`
    const buf = await fakenotifwa({ ppurl, username, chat, tanggal, jam })
    if (!buf) throw new Error('hasil gambar kosong')
    await send(sock, m, buf, '✅ Fake notif WhatsApp selesai')
    await react(sock, m, '✅')
  } catch (e) {
    console.error('[fakenotif]', e); await react(sock, m, '❌')
    reply('❌ Gagal membuat gambar: ' + e.message)
  }
}
