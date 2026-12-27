// Silenciar miembro: los mensajes del miembro silenciado son borrados automáticamente por el bot.
//   .mute @user | (responder)   .unmute @user | (responder)   .listmute
import mod from '../../lib/group/moderation.js'

export default {
  platform: 'whatsapp',
  name: 'mute',
  alias: ['unmute', 'listmute'],
  category: 'group',
  group: true,
  desc: 'Silenciar miembro (#mute @user, #unmute @user, #listmute)',

  async run({ sock, m, command, args, reply, isOwner, prefix }) {
    const check = await mod.requireAdmin(sock, m, isOwner)
    if (check.error) return reply(`❌ ${check.error}`)
    const list = mod.getMuted(m.chat)
    if (command === 'listmute') {
      if (!list.length) return reply('No hay miembros silenciados.')
      return sock.sendMessage(m.chat, { text: `*MIEMBROS SILENCIADOS* (${list.length})\n\n` + list.map((n, i) => `${i + 1}. @${n}`).join('\n'), mentions: list.map((n) => n + '@s.whatsapp.net') }, { quoted: m.msg })
    }
    const targets = mod.targetsOf(m, args)
    if (!targets.length) return reply(`Etiqueta o responde a un miembro.\nEjemplo: ${prefix}${command} @user`)
    const nums = targets.map(mod.num)
    if (command === 'mute') {
      if (nums.some((n) => mod.num(sock.user?.id) === n)) return reply('No se puede silenciar al propio bot.')
      mod.setMuted(m.chat, [...list, ...nums])
      let msg = `🔇 ${nums.map((n) => '@' + n).join(', ')} silenciado. Sus mensajes serán borrados.`
      if (!check.botAdmin) msg += '\n\n⚠️ El bot aún no es admin del grupo; hazlo admin primero.'
      return sock.sendMessage(m.chat, { text: msg, mentions: targets }, { quoted: m.msg })
    }
    mod.setMuted(m.chat, list.filter((n) => !nums.includes(n)))
    return sock.sendMessage(m.chat, { text: `🔊 ${nums.map((n) => '@' + n).join(', ')} ya no está silenciado.`, mentions: targets }, { quoted: m.msg })
  }
}
