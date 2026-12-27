// .infouser [@tag | responder | número] — info del usuario: estado, límite diario, registro, actividad en el grupo (port de Haimiya MD).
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
  desc: 'Info del usuario: estado, límite, registro, actividad (#infouser @tag / responder / número)',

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
    const status = isOwnerU ? '👑 Dueño' : isPremU ? '⭐ Premium' : reg ? '✅ Registrado' : '❌ Sin registrar'

    let premLine = ''
    if (prem && isPremU && !isOwnerU) premLine = prem.exp === 0 ? '\n├─ 👑 *Premium:* ✅ permanente' : `\n├─ 👑 *Premium:* ✅ (quedan ${Math.max(0, Math.ceil((prem.exp - Date.now()) / kit.DAY))} días)`

    let grupBlock = ''
    if (m.isGroup) {
      const seen = ex.getActivity(m.chat).seen
      const last = Math.max(0, ...ids.map((x) => seen[mod.num(x)] || 0))
      const role = p ? (p.admin === 'superadmin' ? 'Dueño del grupo' : p.admin === 'admin' ? 'Admin' : 'Miembro') : 'No es miembro de este grupo'
      grupBlock = `│\n├─ 👥 *En este grupo*\n│  ├─ 🎖️ Rol: ${role}\n│  └─ 💬 Último chat: ${last ? kit.ago(Date.now() - last) : 'sin actividad registrada'}\n`
    }

    const limLine = lim.unlimited ? '♾️ Sin límite' : `${lim.used}/${lim.max}\n│     ${kit.bar(lim.used, lim.max)}`
    const text =
`╭─⬣「 *INFORMACIÓN DEL USUARIO* 」⬣
│
├─ 📱 *Número:* ${number}
├─ 🏷️ *Estado:* ${status}${premLine}
${reg ? `├─ 🧾 *Nombre registrado:* ${reg.name}${reg.age ? ` (${reg.age} años)` : ''}\n` : ''}│
├─ 📊 *Límite de hoy:* ${limLine}
${grupBlock}│
├─ 🛡️ *Seguridad*
│  ├─ ${banned ? '🔴' : '🟢'} Baneado: ${banned ? 'Sí' : 'No'}
│  └─ 📅 Registrado: ${reg && reg.regAt ? kit.dateTimeId(reg.regAt) : 'Sin registro'}
│
├─ 🔗 *Contacto:* wa.me/${number}
╰─⬣`

    let pp = null
    try { pp = await sock.profilePictureUrl(target, 'image') } catch {}
    if (pp) {
      try { return await sock.sendMessage(m.chat, { image: { url: pp }, caption: text, mentions: [target] }, { quoted: m.msg }) } catch {}
    }
    return reply(text, [target])
  }
}
