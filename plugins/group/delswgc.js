/*
 * name    : DelSwgc
 * creator : yans (versión zapo-js), adaptado a Baileys
 * source  : https://whatsapp.com/channel/0029Vb9w8nY0QeacvmqJ0U0w
 * Uso     : responde al estado del grupo y escribe .delswgc
 * Acceso  : owner y admin del grupo; el bot debe ser admin
 */
const num = (jid) => String(jid || '').split('@')[0].split(':')[0]

export default {
  platform: 'whatsapp',
  name: 'delswgc',
  category: 'group',
  group: true,
  needsInfo: true, // para que el handler rellene isAdmin
  desc: 'Borrar estado del grupo: responde al estado y luego #delswgc',

  async run({ sock, m, reply, isOwner, isAdmin, prefix }) {
    if (!isOwner && !isAdmin) return reply('Solo para el owner y los admins del grupo.')
    const info = m.contextInfo
    if (!info?.stanzaId || !info.participant) return reply(`Responde al estado del grupo, luego escribe ${prefix}delswgc`)
    const fromMe = [sock.user?.id, sock.user?.lid].filter(Boolean).map(num).includes(num(info.participant))
    try {
      await sock.sendMessage(m.chat, { delete: { remoteJid: m.chat, id: info.stanzaId, fromMe, participant: info.participant } })
    } catch (e) {
      await reply(`No se pudo borrar: ${e.message}\nComprueba si el bot ya es admin.`)
    }
  }
}
