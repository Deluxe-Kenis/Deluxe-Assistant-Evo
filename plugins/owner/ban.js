// Ban global (owner): el bot ignora al usuario baneado en todos los chats.
//   #ban @usuario | (responder) | 628xx    #unban ...    #listban
import mod from '../../lib/group/moderation.js'

export default {
  platform: 'whatsapp',
  name: 'ban',
  alias: ['unban', 'listban'],
  category: 'owner',
  owner: true,
  desc: 'Banear/desbanear usuarios del bot (#ban, #unban, #listban)',

  async run({ sock, m, command, args, reply, prefix }) {
    if (command === 'listban') {
      const b = mod.getBanned()
      if (!b.length) return reply('No hay usuarios baneados.')
      return sock.sendMessage(m.chat, { text: `*USUARIOS BANEADOS* (${b.length})\n\n` + b.map((n, i) => `${i + 1}. @${n}`).join('\n'), mentions: b.map((n) => n + '@s.whatsapp.net') }, { quoted: m.msg })
    }
    let targets = mod.targetsOf(m, args)
    if (!targets.length && !m.isGroup) targets = [m.chat]
    if (!targets.length) return reply(`Etiqueta/responde a un usuario o escribe su número.\nEjemplo: ${prefix}${command} 62812xxxx`)
    const nums = targets.map(mod.num)
    const owners = [].concat(global.owner || []).map(String)
    if (command === 'ban' && nums.some((n) => owners.includes(n))) return reply('No se puede banear a un owner.')

    if (command === 'ban' || command === 'unban') {
      const res = nums.map((n) => (command === 'ban' ? mod.ban(n) : mod.unban(n)))
      const done = nums.filter((_, i) => res[i])
      if (!done.length) return reply(command === 'ban' ? '❌ El usuario ya está baneado.' : '❌ El usuario no está en la lista de baneados.')
      return sock.sendMessage(m.chat, { text: `${command === 'ban' ? '🚫 Baneado' : '✅ Desbaneado'}: ${done.map((n) => '@' + n).join(', ')}`, mentions: targets }, { quoted: m.msg })
    }
  }
}
