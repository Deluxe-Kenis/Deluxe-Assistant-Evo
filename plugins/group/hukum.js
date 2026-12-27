// Castigar a un usuario: todos sus mensajes en el grupo son borrados por el bot (port de Haimiya MD). El bot debe ser admin.
//   .hukum @user | responder | número   .unhukum @user   .listhukum
import mod from '../../lib/group/moderation.js'
import ex from '../../lib/group/extras.js'

export default {
  platform: 'whatsapp',
  name: 'hukum',
  alias: ['unhukum', 'listhukum'],
  category: 'group',
  group: true,
  desc: 'Castigar a un miembro: sus mensajes se borran automáticamente (#hukum @user, #unhukum @user, #listhukum)',

  async run({ sock, m, command, args, reply, isOwner, prefix }) {
    const check = await mod.requireAdmin(sock, m, isOwner)
    if (check.error) return reply(`❌ ${check.error}`)
    const send = (text, jids = []) => sock.sendMessage(m.chat, { text, mentions: jids }, { quoted: m.msg })

    if (command === 'listhukum') {
      const list = ex.listHukum(m.chat)
      if (!list.length) return reply('📋 Todavía no hay nadie castigado en este grupo.')
      return send(`*LISTA DE CASTIGADOS* (${list.length})\n\n${list.map((n, i) => `${i + 1}. @${n}`).join('\n')}`, list.map((n) => n + '@s.whatsapp.net'))
    }
    const targets = mod.targetsOf(m, args)
    if (!targets.length) return reply(`Etiqueta, responde o escribe el número del objetivo.\nEjemplo: ${prefix}${command} @user`)
    const nums = targets.map(mod.num)

    if (command === 'unhukum') {
      const freed = nums.filter((n) => ex.removeHukum(m.chat, n))
      if (!freed.length) return reply('ℹ️ Ese usuario no está castigado.')
      return send(`✅ ${freed.map((n) => '@' + n).join(', ')} ya no está castigado.`, freed.map((n) => n + '@s.whatsapp.net'))
    }
    if (!check.botAdmin) return reply('❌ Haz admin al bot primero para que pueda borrar mensajes.')
    const me = [sock.user?.id, sock.user?.lid].map(mod.num)
    if (nums.some((n) => me.includes(n))) return reply('❌ No se puede castigar al propio bot.')
    if (nums.some((n) => ex.idsOf(m).includes(n))) return reply('❌ No puedes castigarte a ti mismo.')
    const added = nums.filter((n) => ex.addHukum(m.chat, n, mod.num(m.sender)))
    if (!added.length) return reply('⚠️ Ese usuario ya está castigado.')
    return send(`🔨 ${added.map((n) => '@' + n).join(', ')} *castigado*.\nEl bot borrará todos sus mensajes hasta que uses ${prefix}unhukum.`, added.map((n) => n + '@s.whatsapp.net'))
  }
}
