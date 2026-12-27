// Antilink & moderasi grup. true = pesan sudah ditangani
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)

export async function guard({ sock, m, config }) {
  const platform = sock.platform || 'whatsapp'
  // Antilink & antiswgc: periksa SEMUA pesan grup (juga yang bukan command). Kalau dihapus -> berhenti.
  if (platform === 'whatsapp' && !m.fromMe) {
    try {
      const guard = require('../lib/group/guard')
      if (await (m.isGroup ? guard.enforce(sock, m) : guard.enforceDm(sock, m))) return true
    } catch (e) { console.error('[guard]', e) }
    // Moderasi grup: mute, antitoxic, antispam (lib/group/moderation.js)
    try {
      if (m.isGroup && await require('../lib/group/moderation').enforce(sock, m)) return true
      if (m.isGroup && await require('../lib/group/shield').enforce(sock, m)) return true // anti media/virtex/tagall/promosi
      if (m.isGroup && await require('../lib/group/protect').enforce(sock, m)) return true // antijudol/antiphising/anticustom
      if (m.isGroup && await require('../lib/group/admintools').slowEnforce(sock, m, config.get('prefix'))) return true // .slowmode
      if (m.isGroup && await require('../lib/group/extras').enforce(sock, m)) return true // hukum (hapus pesan) + pantau aktivitas (.listinaktif)
    } catch (e) { console.error('[moderation]', e) }
  }

  return false
}
