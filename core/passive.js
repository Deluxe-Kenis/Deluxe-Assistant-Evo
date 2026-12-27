// Mensajes sin prefijo: respuestas de quiz, lista de tienda, etc.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import access from '../lib/access.js'

export async function passive({ sock, msg, m, config }) {
  const platform = sock.platform || 'whatsapp'
    // respuestas de quiz / pasos de duelo escritos sin prefijo (lib/quiz/engine.js)
    if (platform === 'whatsapp') {
      try {
        const ids = [m.sender, ...m.altIds]
        const owner = m.fromMe || access.isOwner(ids)
        if (owner || (config.get('mode') !== 'self' && !require('../lib/group/moderation').isBanned(ids))) {
          if (!await require('../lib/quiz/engine').onText(sock, m) && !await require('../lib/storelist').passive(sock, m)) await require('../lib/rzplus').passive(sock, m, { isOwner: owner })
          try { await require('../lib/vxpack').passive(sock, msg, m, owner) } catch (e) { console.error('[vxpack]', e.message) }
        }
      } catch (e) { console.error('[quiz]', e) }
    }
}
