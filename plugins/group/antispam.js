// Anti-spam de chat (port de Haimiya MD).
//   .antispam on|off | delete|kick | max <n> | window <segundos>
// Más de <max> mensajes en <window> segundos = spam. Modo kick: expulsado tras 3 avisos.
import mod from '../../lib/group/moderation.js'

export default {
  platform: 'whatsapp',
  name: 'antispam',
  alias: ['antispamchat'],
  category: 'group',
  group: true,
  desc: 'Anti-spam de chat (#antispam on|off, delete|kick, max n, window segundos)',

  async run({ sock, m, text, reply, isOwner, prefix }) {
    const [a, b] = text.trim().toLowerCase().split(/\s+/)
    const cfg = mod.getFeature(m.chat, 'antispam')
    const status = () => [
      `*ANTISPAM* — ${cfg.on ? '🟢 activado' : '⚪ desactivado'}`,
      `• Límite : ${cfg.max} mensajes / ${cfg.window} segundos`,
      `• Acción : ${cfg.action === 'kick' ? 'borrar + expulsar (3 avisos)' : 'borrar mensaje + aviso'}`,
      '', `${prefix}antispam on|off`, `${prefix}antispam delete | kick`, `${prefix}antispam max <3-30>`, `${prefix}antispam window <3-60>`
    ].join('\n')
    const n = /^\d+$/.test(b || '') ? +b : null
    const patch = {
      on: { on: true }, off: { on: false }, delete: { action: 'delete' }, hapus: { action: 'delete' }, kick: { action: 'kick' },
      max: n ? { max: Math.min(Math.max(n, 3), 30) } : null, window: n ? { window: Math.min(Math.max(n, 3), 60) } : null
    }[a]
    if (!patch) return reply(status())
    const check = await mod.requireAdmin(sock, m, isOwner)
    if (check.error) return reply(`❌ ${check.error}`)
    const next = mod.setFeature(m.chat, 'antispam', patch)
    let msg = `✅ Antispam ${next.on ? 'activado' : 'desactivado'} • ${next.max} mensajes/${next.window} segundos • acción: ${next.action === 'kick' ? 'expulsar' : 'borrar mensaje'}.`
    if (next.on && !check.botAdmin) msg += '\n\n⚠️ El bot aún no es admin del grupo; hazlo admin primero.'
    return reply(msg)
  }
}
