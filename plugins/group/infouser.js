// .infouser [@tag | reply | nomor] — info user: status, limit harian, pendaftaran, aktivitas grup (port Haimiya MD).
import kit from '../../lib/group/infokit.js'
import ex from '../../lib/group/extras.js'
import mod from '../../lib/group/moderation.js'
import users from '../../lib/users.js'
import limit from '../../lib/limit.js'
import access from '../../lib/access.js'

export default {
  platform: 'whatsapp',
  name: 'infouser',
  alias: ['userinfo', 'cekuser'],
  category: 'group',
  limit: true,
  desc: 'Info user: status, limit, pendaftaran, aktivitas (.infouser @tag / reply / nomor)',

  async run({ sock, m, args, reply }) {
    const target = mod.targetsOf(m, args)[0] || m.sender
    let meta = null
    if (m.isGroup) meta = await sock.groupMetadata(m.chat).catch(() => null)
    const p = meta ? kit.findP(meta, target) : null
    const ids = kit.allIds(p, target)
    const number = kit.phoneOf(p, target)

    const isOwnerU = access.isOwner(ids)
    const isPremU = access.isPremium(ids)
    const prem = access.premiumExpiry(ids)
    const reg = users.get(ids)
    const banned = mod.isBanned(ids)
    const lim = limit.status(ids, isOwnerU || isPremU)
    const status = isOwnerU ? '👑 Owner' : isPremU ? '⭐ Premium' : reg ? '✅ Terdaftar' : '❌ Belum terdaftar'

    let premLine = ''
    if (prem && isPremU && !isOwnerU) premLine = prem.exp === 0 ? '\n├─ 👑 *Premium:* ✅ permanen' : `\n├─ 👑 *Premium:* ✅ (${Math.max(0, Math.ceil((prem.exp - Date.now()) / kit.DAY))} hari tersisa)`

    let grupBlock = ''
    if (m.isGroup) {
      const seen = ex.getActivity(m.chat).seen
      const last = Math.max(0, ...ids.map((x) => seen[mod.num(x)] || 0))
      const role = p ? (p.admin === 'superadmin' ? 'Pemilik grup' : p.admin === 'admin' ? 'Admin' : 'Anggota') : 'Bukan anggota grup ini'
      grupBlock = `│\n├─ 👥 *Di Grup Ini*\n│  ├─ 🎖️ Peran: ${role}\n│  └─ 💬 Terakhir chat: ${last ? kit.ago(Date.now() - last) : 'belum terpantau'}\n`
    }

    const limLine = lim.unlimited ? '♾️ Tanpa batas' : `${lim.used}/${lim.max}\n│     ${kit.bar(lim.used, lim.max)}`
    const text =
`╭─⬣「 *INFORMASI USER* 」⬣
│
├─ 📱 *Nomor:* ${number}
├─ 🏷️ *Status:* ${status}${premLine}
${reg ? `├─ 🧾 *Nama Daftar:* ${reg.name}${reg.age ? ` (${reg.age} th)` : ''}\n` : ''}│
├─ 📊 *Limit Hari Ini:* ${limLine}
${grupBlock}│
├─ 🛡️ *Keamanan*
│  ├─ ${banned ? '🔴' : '🟢'} Banned: ${banned ? 'Ya' : 'Tidak'}
│  └─ 📅 Terdaftar: ${reg && reg.regAt ? kit.dateTimeId(reg.regAt) : 'Tidak terdaftar'}
│
├─ 🔗 *Kontak:* wa.me/${number}
╰─⬣`

    let pp = null
    try { pp = await sock.profilePictureUrl(target, 'image') } catch {}
    if (pp) {
      try { return await sock.sendMessage(m.chat, { image: { url: pp }, caption: text, mentions: [target] }, { quoted: m.msg }) } catch {}
    }
    return reply(text, [target])
  }
}
