// .sidercek [días] — lista de miembros que nunca/hace mucho no escriben (lectores silenciosos). Solo admin del grupo (port de Haimiya MD).
// Datos del monitoreo de actividad del bot (lib/group/extras.js); solo cubre el tiempo desde que el bot monitorea este grupo.
import kit from '../../lib/group/infokit.js'
import ex from '../../lib/group/extras.js'
import mod from '../../lib/group/moderation.js'
import access from '../../lib/access.js'

export default {
  platform: 'whatsapp',
  name: 'sidercek',
  alias: ['cekslider', 'ceksider'],
  category: 'group',
  group: true,
  desc: 'Comprobar miembros lectores silenciosos (#sidercek 7 = sin escribir en los últimos 7 días)',

  async run({ sock, m, args, prefix, reply, isOwner }) {
    const check = await mod.requireAdmin(sock, m, isOwner)
    if (check.error) return reply(`❌ ${check.error}`)

    const days = Math.min(Math.max(parseInt(args.find((t) => /^\d+$/.test(t))) || 7, 1), 365)
    const { since, seen } = ex.getActivity(m.chat)
    const tracked = (Date.now() - since) / kit.DAY
    if (tracked < 1 / 24) return reply(`El bot lleva solo ${Math.round(tracked * 1440)} minutos monitoreando este grupo, aún no es suficiente para evaluar. Inténtalo más tarde.`)

    const window = Math.min(days, tracked)
    const limitAt = Date.now() - window * kit.DAY
    const me = [sock.user && sock.user.id, sock.user && sock.user.lid].map(mod.num)
    const sider = [], aktif = []
    let admins = 0
    for (const p of check.meta.participants) {
      if (kit.isAdminP(p)) { admins++; continue }
      const keys = kit.idsOf(p).map(mod.num)
      if (keys.some((k) => me.includes(k))) continue
      if (access.isOwner(kit.idsOf(p))) continue
      const last = Math.max(0, ...keys.map((k) => seen[k] || 0))
      if (last >= limitAt) aktif.push(p)
      else sider.push({ p, last })
    }

    sider.sort((a, b) => a.last - b.last)
    const shown = sider.slice(0, 60)
    const note = tracked < days ? `\n_Nota: el bot lleva ${tracked.toFixed(1)} días monitoreando, por eso la ventana evaluada es de ${window.toFixed(1)} días._` : ''
    const list = shown.length
      ? shown.map(({ p, last }, i) => `${i + 1}. @${kit.phoneOf(p)} — ${last ? kit.ago(Date.now() - last) : 'nunca ha escrito'}`).join('\n')
      : 'Ninguno. Todos los miembros están activos. 🎉'

    return sock.sendMessage(m.chat, {
      text: `👻 *LECTORES SILENCIOSOS* (${days} días)\n\n👥 Activos : ${aktif.length}\n🕵️ Silenciosos : ${sider.length}\n🛡️ Admins (no cuentan) : ${admins}\n\n${list}${sider.length > shown.length ? `\n...y ${sider.length - shown.length} más` : ''}${note}\n\n_Expulsar a los inactivos: ${prefix}kickinaktif ${days} ya_`,
      mentions: shown.map(({ p }) => p.id)
    }, { quoted: m.msg })
  }
}
