// Cek akses sebelum perintah jalan. null = perintah diabaikan
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import loader from '../lib/loader.js'
import access from '../lib/access.js'

export async function gates({ sock, m, config, command, prefix }) {
  const platform = sock.platform || 'whatsapp'
  const ids = [m.sender, ...m.altIds]
  const isOwner = m.fromMe || access.isOwner(ids) // owner settings.js + owner tambahan (.addowner)
  if (!isOwner && require('../lib/group/moderation').isBanned(ids)) return null // user di-ban (.ban): diabaikan
  const isPremium = isOwner || access.isPremium(ids) // premium (.addprem)
  if (platform === 'whatsapp' && m.isGroup && !isOwner && await require('../lib/group/admintools').locked(sock, m)) return null // .mutegc: command bot hanya untuk admin
  // Gerbang tambahan (owner selalu lolos): grupbot (whitelist grup), pconly/gconly, botmode
  const gb = platform === 'whatsapp' && !isOwner ? loader.findPlugin('grupbot') : null
  const gbOn = !!gb?.isOn?.()
  const gbAllowed = gbOn && m.isGroup && !!gb.isAllowed(m.chat)
  if (gbOn && !gbAllowed) return null // grupbot ON: hanya grup di whitelist yang dilayani
  const gcm = platform === 'whatsapp' && m.isGroup ? require('../lib/group/gcmode') : null // .selfthisgc / .publicthisgc: override mode per grup
  if (gcm && !isOwner && gcm.isSelf(m.chat)) return null
  if (config.get('mode') === 'self' && !isOwner && !gbAllowed && !(gcm && gcm.isPublic(m.chat))) return null // mode self: diam untuk selain owner (kecuali grup whitelist grupbot / .publicthisgc)
  if (platform === 'whatsapp' && !isOwner) {
    if (config.get('pconly') === true && m.isGroup) return null // .pconly: hanya private chat
    if (config.get('gconly') === true && !m.isGroup) return null // .gconly: hanya grup
    const bm = loader.findPlugin('botmode')
    if (bm && !bm.allowed(command)) return null // .botmode <kategori>: hanya kategori itu untuk non-owner
  }
  if (platform === 'whatsapp' && m.isGroup && !isOwner) {
    const sw = loader.findPlugin('sewa')
    if (sw?.gate && await sw.gate(sock, m, command, prefix)) return null // .setsewa on: grup yang belum sewa tidak dilayani (plugins/owner/sewa.js)
  }
  return { ids, isOwner, isPremium }
}
