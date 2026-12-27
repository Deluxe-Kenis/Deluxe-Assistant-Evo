// Hidetag: envía un mensaje mencionando a todos los miembros sin mostrar la lista de etiquetas.
//   .hidetag <texto>   o responde a un mensaje y luego .hidetag
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
export default {
  platform: 'whatsapp',
  name: 'hidetag',
  alias: ['ht', 'totag', 'pengumuman'],
  category: 'group',
  group: true,
  desc: 'Etiquetar a todos los miembros sin que se note (#hidetag <texto> / responder)',

  async run({ sock, m, text, reply, isOwner, prefix }) {
    const mod = require('../../lib/group/moderation')
    const check = await mod.requireAdmin(sock, m, isOwner)
    if (check.error) return reply(`❌ ${check.error}`)
    const mentions = check.meta.participants.map((p) => p.id)
    const body = text.trim() || m.quoted?.text || ''
    if (!body) return reply(`Escribe un texto o responde a un mensaje.\nEjemplo: ${prefix}hidetag Mañana nos vemos a las 8`)
    await sock.sendMessage(m.chat, { text: body, mentions })
  }
}
