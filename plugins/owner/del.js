// #del / #delete — elimina el mensaje respondido.
//  - Mensaje del propio bot: el owner puede eliminarlo en cualquier lugar.
//  - Mensaje de otra persona: solo en grupos, el bot debe ser admin; quien usa debe ser owner / admin del grupo.
import _m147 from '../../lib/util.js'
const { digits } = _m147

export default {
  name: 'del',
  alias: ['delete', 'hapus'],
  category: 'owner',
  platform: 'whatsapp',
  needsInfo: true, // el handler llena ctx.isAdmin para grupos
  desc: 'Eliminar un mensaje (responde a él)',

  async run({ sock, m, reply, isOwner, isAdmin, isGroup, mess }) {
    if (!isOwner && !(isGroup && isAdmin)) return reply(isGroup ? 'Solo admin del grupo / owner.' : mess.owner)
    if (!m.quoted?.id) return reply('Responde al mensaje que quieres eliminar.')

    const strip = (j) => digits(String(j || '').split('@')[0].split(':')[0])
    const me = [sock.user?.id, sock.user?.lid].filter(Boolean).map(strip)
    const fromMe = me.includes(strip(m.quoted.sender))
    const key = { remoteJid: m.chat, fromMe, id: m.quoted.id }
    if (isGroup && !fromMe) key.participant = m.contextInfo?.participant || m.quoted.sender

    await sock.sendMessage(m.chat, { delete: key })
    // también borra el comando #del (solo funciona en grupos si el bot es admin / el mensaje es del bot)
    if (m.fromMe) await sock.sendMessage(m.chat, { delete: m.key }).catch(() => {})
  }
}
