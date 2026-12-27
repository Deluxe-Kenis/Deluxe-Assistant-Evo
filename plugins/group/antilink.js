// cr: Haimiya MD
// .antilinkgc | .antilinkch | .antilinkall  (on|off|delete|kick) — se aplica en lib/group/guard.js
import guard from '../../lib/group/guard.js'

const INFO = { antilinkgc: 'enlaces de grupos de WhatsApp', antilinkch: 'enlaces de canales de WhatsApp', antilinkall: 'todos los enlaces' }
const MAP = { on: { on: true }, off: { on: false }, delete: { action: 'delete' }, hapus: { action: 'delete' }, kick: { action: 'kick' } }

export default {
  platform: 'whatsapp',
  name: 'antilink',
  command: ['antilink', ...Object.keys(INFO)],
  multi: true,
  category: 'group',
  group: true,
  desc: 'Anti-enlaces (grupos, canales, todos)',
  descs: {
    antilink: 'Estado de todos los anti-enlaces',
    ...Object.fromEntries(Object.entries(INFO).map(([k, v]) => [k, `Anti ${v} (on|off|delete|kick)`]))
  },

  async run({ sock, m, command, text, reply, isOwner, prefix }) {
    const arg = text.trim().toLowerCase()
    if (!MAP[arg]) {
      const rows = Object.entries(INFO).map(([k, v]) => {
        const c = guard.get(m.chat, k)
        return `${c.on ? '🟢' : '⚪'} ${prefix}${k} — ${v} (${c.action === 'kick' ? 'borrar + expulsar' : 'borrar'})`
      })
      return reply(`*ANTILINK*\n\n${rows.join('\n')}\n\nUsa: ${prefix}antilinkgc on | off | delete | kick\nLos admins del grupo y el owner no se ven afectados. El bot debe ser admin.`)
    }
    const check = await guard.requireAdmin(sock, m, isOwner)
    if (check.error) return reply(`❌ ${check.error}`)
    const feature = command === 'antilink' ? 'antilinkgc' : command
    const next = guard.set(m.chat, feature, MAP[arg])
    let msg = `✅ ${feature} ${next.on ? 'activado' : 'desactivado'} • acción: ${next.action === 'kick' ? 'borrar + expulsar' : 'borrar mensaje'}.`
    if (next.on && !check.botAdmin) msg += '\n\n⚠️ Haz admin al bot primero para que pueda borrar mensajes.'
    return reply(msg)
  }
}
