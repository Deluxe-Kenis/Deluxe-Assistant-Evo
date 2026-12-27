// cr: Haimiya MD
/*
 * Plugin : antiswgc — borra estados de grupo (SWGC) y etiquetas de grupo en estados de WhatsApp ("SW grup").
 * Uso    : .antiswgc            -> ver estado
 *          .antiswgc on|off     -> activar (admin del grupo permitido) / desactivar
 *          .antiswgc on --admin -> activar, los admins del grupo también se ven afectados (sin expulsión)
 *          .antiswgc delete     -> solo borrar el mensaje de etiqueta de estado   [predeterminado]
 *          .antiswgc kick       -> borrar mensaje + expulsar al remitente
 * Requisito: comando solo para admin del grupo / owner. El bot DEBE ser admin del grupo.
 * Acción : borrar estado, avisar al infractor, cerrar el grupo 3 segundos.
 * Exento : owner del bot, y admins del grupo (excepto modo --admin).
 * Enforce: lib/group/guard.js (llamado desde handler.js para cada mensaje de grupo).
 */
import guard from '../../lib/group/guard.js'

export default {
  platform: 'whatsapp',
  name: 'antiswgc',
  alias: ['antiswgrup', 'antistatusgc'],
  category: 'group',
  group: true,
  desc: 'Anti SWGC y etiquetas de grupo en estados (#antiswgc on|on --admin|off, delete|kick)',

  async run({ sock, m, text, reply, isOwner, prefix }) {
    let arg = text.trim().toLowerCase().replace(/\s+/g, ' ')
    const withAdmin = /^on (--|—) ?admin$/.test(arg) // el móvil suele cambiar -- por —
    if (withAdmin) arg = 'on'
    const cfg = guard.get(m.chat, 'antiswgc')
    const status = () => [
      `*ANTISWGC* — ${cfg.on ? '🟢 activado' : '⚪ desactivado'}`,
      `• Acción : ${cfg.action === 'kick' ? 'borrar + expulsar' : 'borrar mensaje'} + cerrar grupo 3 segundos`,
      `• Afecta : ${cfg.admin ? 'a todos los miembros, incluidos admins' : 'solo a no admins'}`,
      '',
      `${prefix}antiswgc on|off`,
      `${prefix}antiswgc on --admin`,
      `${prefix}antiswgc delete | kick`,
      '',
      `El owner del bot no se ve afectado; los admins del grupo solo se ven afectados en modo --admin. Para probar desde una cuenta owner/admin: ${prefix}antiswgc test [minutos]. El bot debe ser admin.`
    ].join('\n')
    if (arg === 'debug' || arg === 'debug on' || arg === 'debug off') {
      if (!isOwner) return reply('❌ Solo para el owner del bot.')
      global.swgcDebug = arg === 'debug' ? !global.swgcDebug : arg === 'debug on'
      return reply(`🛠️ Debug de antiswgc ${global.swgcDebug ? 'activado' : 'desactivado'}. El log está en la consola: ${global.swgcDebug ? 'se registra cada mensaje de grupo (tipo + clave del mensaje). Envía un SW grup y mira la línea [antiswgc]' : '-'}`)
    }
    if (/^test( |$)/.test(arg)) {
      const chk = await guard.requireAdmin(sock, m, isOwner)
      if (chk.error) return reply(`❌ ${chk.error}`)
      const n = arg.split(' ')[1]
      const min = n === 'off' ? 0 : Math.min(Math.max(parseInt(n) || 5, 1), 30)
      guard.setTest(m.chat, min)
      return reply(min ? `🧪 Modo prueba activado ${min} minutos. Owners/admins también se ven afectados (solo se borra el mensaje, sin expulsión). Asegúrate de que ${prefix}antiswgc on y el bot sea admin, luego etiqueta al grupo en tu estado. Desactivar: ${prefix}antiswgc test off` : '🧪 Modo prueba desactivado.')
    }
    if (!arg || arg === 'status') {
      const meta = await sock.groupMetadata(m.chat).catch(() => null)
      const botAdm = meta ? (guard.botIsAdmin(sock, meta) ? '✅ sí' : '❌ NO es admin (no se pueden borrar mensajes)') : '?'
      return reply(status() + `\n\nBot admin del grupo: ${botAdm}${guard.testActive(m.chat) ? '\n🧪 Modo prueba: activo' : ''}`)
    }

    const map = { on: { on: true, admin: withAdmin }, off: { on: false }, delete: { action: 'delete' }, hapus: { action: 'delete' }, kick: { action: 'kick' } }
    if (!map[arg]) return reply(status())

    const check = await guard.requireAdmin(sock, m, isOwner)
    if (check.error) return reply(`❌ ${check.error}`)
    const next = guard.set(m.chat, 'antiswgc', map[arg])
    let msg = `✅ Antiswgc ${next.on ? 'activado' : 'desactivado'} • acción: ${next.action === 'kick' ? 'borrar + expulsar' : 'borrar mensaje'}.`
    if (next.on) msg += `\nSe aplica a ${next.admin ? 'todos los miembros, incluidos los admins' : 'los no admins'}.`
    if (next.on && !check.botAdmin) msg += '\n\n⚠️ El bot aún no es admin del grupo, así que todavía no puede borrar mensajes. Hazlo admin primero.'
    return reply(msg)
  }
}
