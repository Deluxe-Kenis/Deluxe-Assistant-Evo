// Verificación de acceso antes de ejecutar el comando. null = comando ignorado
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import loader from '../lib/loader.js'
import access from '../lib/access.js'

export async function gates({ sock, m, config, command, prefix }) {
  const platform = sock.platform || 'whatsapp'
  const ids = [m.sender, ...m.altIds]
  const isOwner = m.fromMe || access.isOwner(ids) // owner de settings.js + owners adicionales (.addowner)
  if (!isOwner && require('../lib/group/moderation').isBanned(ids)) return null // usuario baneado (.ban): ignorado
  const isPremium = isOwner || access.isPremium(ids) // premium (.addprem)
  if (platform === 'whatsapp' && m.isGroup && !isOwner && await require('../lib/group/admintools').locked(sock, m)) return null // .mutegc: comandos del bot solo para admin
  // Puertas adicionales (el owner siempre pasa): grupbot (whitelist de grupos), pconly/gconly, botmode
  const gb = platform === 'whatsapp' && !isOwner ? loader.findPlugin('grupbot') : null
  const gbOn = !!gb?.isOn?.()
  const gbAllowed = gbOn && m.isGroup && !!gb.isAllowed(m.chat)
  if (gbOn && !gbAllowed) return null // grupbot ON: solo se atienden grupos en la whitelist
  const gcm = platform === 'whatsapp' && m.isGroup ? require('../lib/group/gcmode') : null // .selfthisgc / .publicthisgc: anula el modo por grupo
  if (gcm && !isOwner && gcm.isSelf(m.chat)) return null
  if (config.get('mode') === 'self' && !isOwner && !gbAllowed && !(gcm && gcm.isPublic(m.chat))) return null // modo self: silencio para no-owners (excepto whitelist grupbot / .publicthisgc)
  if (platform === 'whatsapp' && !isOwner) {
    if (config.get('pconly') === true && m.isGroup) return null // .pconly: solo chat privado
    if (config.get('gconly') === true && !m.isGroup) return null // .gconly: solo grupos
    const bm = loader.findPlugin('botmode')
    if (bm && !bm.allowed(command)) return null // .botmode <categoría>: solo esa categoría para no-owners
  }
  if (platform === 'whatsapp' && m.isGroup && !isOwner) {
    const sw = loader.findPlugin('sewa')
    if (sw?.gate && await sw.gate(sock, m, command, prefix)) return null // .setsewa on: grupos sin alquiler no se atienden (plugins/owner/sewa.js)
  }
  return { ids, isOwner, isPremium }
}
