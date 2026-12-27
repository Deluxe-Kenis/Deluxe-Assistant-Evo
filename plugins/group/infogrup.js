// .infogrup — ringkasan info grup (port Haimiya MD).
import kit from '../../lib/group/infokit.js'
import ex from '../../lib/group/extras.js'
import mod from '../../lib/group/moderation.js'

const clip = (s, n) => { s = String(s || '').trim(); return s.length > n ? s.slice(0, n) + '…' : s }

export default {
  platform: 'whatsapp',
  name: 'infogrup',
  alias: ['infogroup', 'groupinfo'],
  category: 'group',
  group: true,
  desc: 'Info grup: nama, pemilik, jumlah anggota, usia grup',

  async run({ sock, m, reply }) {
    let meta
    try { meta = await sock.groupMetadata(m.chat) } catch { return reply('❌ Gagal mengambil informasi grup.') }
    const parts = meta.participants || []
    const admins = parts.filter(kit.isAdminP)
    const ownerP = (meta.owner && kit.findP(meta, meta.owner)) || parts.find((p) => p.admin === 'superadmin') || admins[0] || null
    const now = Date.now()
    const created = meta.creation ? meta.creation * 1000 : 0
    const monitored = ex.getActivity(m.chat).since

    const text =
`📊 *INFORMASI GRUP*

🏷️ *Nama Grup:* ${meta.subject}
👤 *Pemilik:* ${ownerP ? `@${kit.phoneOf(ownerP, meta.owner)}` : '-'}
👥 *Anggota:* ${parts.length} orang (${admins.length} admin)
📅 *Dibuat:* ${created ? kit.dateId(created) : '-'}
⏳ *Usia Grup:* ${created ? Math.floor((now - created) / kit.DAY) : '-'} hari
🤖 *Dipantau Bot:* ${Math.floor((now - monitored) / kit.DAY)} hari
💬 *Kirim Pesan:* ${meta.announce ? 'Hanya admin' : 'Semua anggota'}
✏️ *Edit Info Grup:* ${meta.restrict ? 'Hanya admin' : 'Semua anggota'}
📝 *Deskripsi:* ${meta.desc ? clip(meta.desc, 150) : 'Tidak ada deskripsi'}

🆔 *ID Grup:* ${m.chat}`

    const mentions = ownerP ? [ownerP.id] : []
    let pp = null
    try { pp = await sock.profilePictureUrl(m.chat, 'image') } catch {}
    if (pp) {
      try { return await sock.sendMessage(m.chat, { image: { url: pp }, caption: text, mentions }, { quoted: m.msg }) } catch {}
    }
    return reply(text, mentions)
  }
}
