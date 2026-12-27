// .infogrup — resumen de la información del grupo (port de Haimiya MD).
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
  desc: 'Info del grupo: nombre, dueño, número de miembros, antigüedad del grupo',

  async run({ sock, m, reply }) {
    let meta
    try { meta = await sock.groupMetadata(m.chat) } catch { return reply('❌ No se pudo obtener la información del grupo.') }
    const parts = meta.participants || []
    const admins = parts.filter(kit.isAdminP)
    const ownerP = (meta.owner && kit.findP(meta, meta.owner)) || parts.find((p) => p.admin === 'superadmin') || admins[0] || null
    const now = Date.now()
    const created = meta.creation ? meta.creation * 1000 : 0
    const monitored = ex.getActivity(m.chat).since

    const text =
`📊 *INFORMACIÓN DEL GRUPO*

🏷️ *Nombre del grupo:* ${meta.subject}
👤 *Dueño:* ${ownerP ? `@${kit.phoneOf(ownerP, meta.owner)}` : '-'}
👥 *Miembros:* ${parts.length} personas (${admins.length} admins)
📅 *Creado:* ${created ? kit.dateId(created) : '-'}
⏳ *Antigüedad del grupo:* ${created ? Math.floor((now - created) / kit.DAY) : '-'} días
🤖 *Monitoreado por el bot:* ${Math.floor((now - monitored) / kit.DAY)} días
💬 *Enviar mensajes:* ${meta.announce ? 'Solo admins' : 'Todos los miembros'}
✏️ *Editar info del grupo:* ${meta.restrict ? 'Solo admins' : 'Todos los miembros'}
📝 *Descripción:* ${meta.desc ? clip(meta.desc, 150) : 'Sin descripción'}

🆔 *ID del grupo:* ${m.chat}`

    const mentions = ownerP ? [ownerP.id] : []
    let pp = null
    try { pp = await sock.profilePictureUrl(m.chat, 'image') } catch {}
    if (pp) {
      try { return await sock.sendMessage(m.chat, { image: { url: pp }, caption: text, mentions }, { quoted: m.msg }) } catch {}
    }
    return reply(text, mentions)
  }
}
