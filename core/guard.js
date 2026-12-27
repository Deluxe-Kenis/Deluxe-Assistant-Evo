// Antilink y moderación de grupo. true = mensaje ya atendido
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)

export async function guard({ sock, m, config }) {
  const platform = sock.platform || 'whatsapp'
  // Antilink y antiswgc: revisar TODOS los mensajes de grupo (también los que no son comandos). Si se elimina -> detener.
  if (platform === 'whatsapp' && !m.fromMe) {
    try {
      const guard = require('../lib/group/guard')
      if (await (m.isGroup ? guard.enforce(sock, m) : guard.enforceDm(sock, m))) return true
    } catch (e) { console.error('[guard]', e) }
    // Moderación de grupo: mute, antitoxic, antispam (lib/group/moderation.js)
    try {
      if (m.isGroup && await require('../lib/group/moderation').enforce(sock, m)) return true
      if (m.isGroup && await require('../lib/group/shield').enforce(sock, m)) return true // anti medios/virtex/tagall/promoción
      if (m.isGroup && await require('../lib/group/protect').enforce(sock, m)) return true // antijudol/antiphising/anticustom
      if (m.isGroup && await require('../lib/group/admintools').slowEnforce(sock, m, config.get('prefix'))) return true // .slowmode
      if (m.isGroup && await require('../lib/group/extras').enforce(sock, m)) return true // sanciones (borrar mensaje) + seguimiento de actividad (.listinaktif)
    } catch (e) { console.error('[moderation]', e) }
  }

  return false
}
