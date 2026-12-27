// Anti-insultos (port de Haimiya MD).
//   .antitoxic on|off | delete|kick | limit <n>
//   .listtoxic            -> lista de palabras (admin)
//   .addtoxic <palabra> / .deltoxic <palabra>  -> gestionar la lista de palabras (owner)
// Enforce: lib/group/moderation.js. Admins del grupo y owner exentos. El bot debe ser admin.
import mod from '../../lib/group/moderation.js'

export default {
  platform: 'whatsapp',
  name: 'antitoxic',
  alias: ['antikasar', 'addtoxic', 'deltoxic', 'listtoxic'],
  category: 'group',
  group: true,
  desc: 'Anti-insultos (#antitoxic on|off, delete|kick, limit n)',

  async run({ sock, m, command, text, reply, isOwner, prefix }) {
    if (command === 'listtoxic') return reply(`*LISTA DE PALABRAS TÓXICAS* (${mod.getToxic().length})\n\n${mod.getToxic().join(', ') || '-'}`)
    if (command === 'addtoxic' || command === 'deltoxic') {
      if (!isOwner) return reply('Solo para el owner.')
      const w = text.trim().toLowerCase()
      if (!w) return reply(`Ejemplo: ${prefix}${command} palabra`)
      const ok = command === 'addtoxic' ? mod.addToxic(w) : mod.delToxic(w)
      return reply(ok ? `✅ "${w}" ${command === 'addtoxic' ? 'añadida' : 'eliminada'}.` : `❌ "${w}" ${command === 'addtoxic' ? 'ya existía' : 'no se encontró'}.`)
    }
    const [a, b] = text.trim().toLowerCase().split(/\s+/)
    const cfg = mod.getFeature(m.chat, 'antitoxic')
    const status = () => [
      `*ANTITOXIC* — ${cfg.on ? '🟢 activado' : '⚪ desactivado'}`,
      `• Acción : ${cfg.action === 'kick' ? `borrar + expulsar (tras ${cfg.limit}x)` : 'borrar mensaje + aviso'}`,
      '', `${prefix}antitoxic on|off`, `${prefix}antitoxic delete | kick`, `${prefix}antitoxic limit <número>`, `${prefix}listtoxic`
    ].join('\n')
    const patch = { on: { on: true }, off: { on: false }, delete: { action: 'delete' }, hapus: { action: 'delete' }, kick: { action: 'kick' } }[a]
    const lim = a === 'limit' && /^\d+$/.test(b || '') ? { limit: Math.min(Math.max(+b, 1), 10) } : null
    if (!patch && !lim) return reply(status())
    const check = await mod.requireAdmin(sock, m, isOwner)
    if (check.error) return reply(`❌ ${check.error}`)
    const next = mod.setFeature(m.chat, 'antitoxic', patch || lim)
    let msg = `✅ Antitoxic ${next.on ? 'activado' : 'desactivado'} • acción: ${next.action === 'kick' ? `expulsar (${next.limit}x)` : 'borrar mensaje'}.`
    if (next.on && !check.botAdmin) msg += '\n\n⚠️ El bot aún no es admin del grupo; hazlo admin primero.'
    return reply(msg)
  }
}
