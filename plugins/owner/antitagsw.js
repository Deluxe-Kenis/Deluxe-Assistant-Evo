// cr: Haimiya MD
/*
 * Plugin : antitagsw — protege al bot de quienes etiquetan (tag) su número en estados de WhatsApp.
 * Uso    : #antitagsw            -> ver estado
 *          #antitagsw on|off     -> activar / desactivar (global, todos los chats privados)
 *          #antitagsw block      -> el que etiqueta queda bloqueado al instante   [por defecto]
 *          #antitagsw warn       -> solo advertencia (máx. 1 vez por hora por persona)
 * Requisito : solo owner. El owner nunca se ve afectado.
 * Enforce: lib/group/guard.js (enforceDm, llamado desde handler.js para chats privados).
 */
import guard from '../../lib/group/guard.js'

export default {
  platform: 'whatsapp',
  name: 'antitagsw',
  alias: ['antitagstatus', 'antitagswkick'],
  category: 'group',
  desc: 'Anti etiqueta de grupo en estados WA (grupo: #antitagsw on|off, delete|kick) / bloquear a quien etiqueta al bot (chat privado, owner)',

  async run({ sock, m, text, reply, prefix, isOwner, command }) {
    let arg = text.trim().toLowerCase().replace(/\s+/g, ' ')
    const withAdmin = m.isGroup && /^on (--|—) ?admin$/.test(arg)
    if (withAdmin) arg = 'on'

    // ── En GRUPO: por grupo, solo admin del grupo / owner ──
    if (m.isGroup) {
      const cfg = guard.get(m.chat, 'antitagsw')
      const status = () => [
        `*ANTITAGSW GRUPO* — ${cfg.on ? '🟢 activo' : '⚪ inactivo'}`,
        `• Acción : ${cfg.action === 'kick' ? 'borrar + 3 avisos y expulsar' : 'borrar mensaje'}`,
        '',
        `• Afecta : ${cfg.admin ? 'todos los miembros, incluidos admins' : 'solo a no-admins'}`,
        `${prefix}antitagsw on|off`,
        `${prefix}antitagsw on --admin`,
        `${prefix}antitagsw delete | kick`,
        `${prefix}antitagswkick  (activa directamente el modo kick)`,
        '',
        'Borra mensajes de "etiqueta de grupo en estado WA". El owner del bot nunca se ve afectado; los admins del grupo solo en modo --admin. El bot debe ser admin.'
      ].join('\n')
      if (/^test( |$)/.test(arg)) {
        const chk = await guard.requireAdmin(sock, m, isOwner)
        if (chk.error) return reply(`❌ ${chk.error}`)
        const n = arg.split(' ')[1]
        const min = n === 'off' ? 0 : Math.min(Math.max(parseInt(n) || 5, 1), 30)
        guard.setTest(m.chat, min)
        return reply(min ? `🧪 Modo prueba activo ${min} minutos. Owner/admin también afectados (solo borra mensajes, sin kick). Asegúrate de tener #antitagsw on y al bot como admin. Desactivar: ${prefix}antitagsw test off` : '🧪 Modo prueba desactivado.')
      }
      let patch = { on: { on: true, admin: withAdmin }, off: { on: false }, delete: { action: 'delete' }, hapus: { action: 'delete' }, kick: { action: 'kick', on: true } }[arg]
      if (command === 'antitagswkick' && !arg) patch = { action: 'kick', on: true }
      if (command === 'antitagswkick' && arg === 'off') patch = { on: false }
      if (!patch) {
        const meta = await sock.groupMetadata(m.chat).catch(() => null)
        const botAdm = meta ? (guard.botIsAdmin(sock, meta) ? '✅ sí' : '❌ NO es admin (no se pueden borrar mensajes)') : '?'
        return reply(status() + `\n\nBot admin del grupo: ${botAdm}`)
      }
      const check = await guard.requireAdmin(sock, m, isOwner)
      if (check.error) return reply(`❌ ${check.error}`)
      const next = guard.set(m.chat, 'antitagsw', patch)
      let msg = `✅ Antitagsw ${next.on ? 'activo' : 'inactivo'} • acción ${next.action === 'kick' ? 'borrar + 3 avisos y expulsar' : 'borrar mensaje'}.`
      if (next.on && !check.botAdmin) msg += '\n\n⚠️ El bot aún no es admin del grupo, así que todavía no puede borrar mensajes. Hazlo admin primero.'
      return reply(msg)
    }

    // ── En CHAT PRIVADO: global, solo owner (personas que etiquetan el número del bot en estados) ──
    if (!isOwner) return reply('❌ En chat privado es solo para el owner del bot. Para grupos, usa este comando dentro del grupo.')
    const status = () => {
      const c = guard.getGlobal()
      return [
        `*ANTITAGSW (CHAT PRIVADO)* — ${c.on ? '🟢 activo' : '⚪ inactivo'}`,
        `• Acción : ${c.action === 'warn' ? 'advertencia' : 'bloqueo'}`,
        '',
        `${prefix}antitagsw on|off`,
        `${prefix}antitagsw block | warn`,
        '',
        'Aplica a quienes etiquetan el número del bot en estados. El owner no se ve afectado.',
        'Para el anti etiqueta de estados en grupos, ejecuta este comando dentro del grupo.'
      ].join('\n')
    }
    const map = { on: { on: true }, off: { on: false }, block: { action: 'block' }, blokir: { action: 'block' }, warn: { action: 'warn' } }
    if (!map[arg]) return reply(status())
    const c = guard.setGlobal(map[arg])
    return reply(`✅ Antitagsw ${c.on ? 'activo' : 'inactivo'} • acción ${c.action === 'warn' ? 'advertencia' : 'bloqueo'}.`)
  }
}
