// Mute member: pesan member yang di-mute otomatis dihapus bot.
//   .mute @user | (reply)   .unmute @user | (reply)   .listmute
import mod from '../../lib/group/moderation.js'

export default {
  platform: 'whatsapp',
  name: 'mute',
  alias: ['unmute', 'listmute'],
  category: 'group',
  group: true,
  desc: 'Bungkam member (.mute @user, .unmute @user, .listmute)',

  async run({ sock, m, command, args, reply, isOwner, prefix }) {
    const check = await mod.requireAdmin(sock, m, isOwner)
    if (check.error) return reply(`❌ ${check.error}`)
    const list = mod.getMuted(m.chat)
    if (command === 'listmute') {
      if (!list.length) return reply('Tidak ada member yang di-mute.')
      return sock.sendMessage(m.chat, { text: `*MEMBER DI-MUTE* (${list.length})\n\n` + list.map((n, i) => `${i + 1}. @${n}`).join('\n'), mentions: list.map((n) => n + '@s.whatsapp.net') }, { quoted: m.msg })
    }
    const targets = mod.targetsOf(m, args)
    if (!targets.length) return reply(`Tag atau reply member.\nContoh: ${prefix}${command} @user`)
    const nums = targets.map(mod.num)
    if (command === 'mute') {
      if (nums.some((n) => mod.num(sock.user?.id) === n)) return reply('Tidak bisa mute bot sendiri.')
      mod.setMuted(m.chat, [...list, ...nums])
      let msg = `🔇 ${nums.map((n) => '@' + n).join(', ')} di-mute. Pesannya akan dihapus.`
      if (!check.botAdmin) msg += '\n\n⚠️ Bot belum jadi admin grup, jadikan admin dulu.'
      return sock.sendMessage(m.chat, { text: msg, mentions: targets }, { quoted: m.msg })
    }
    mod.setMuted(m.chat, list.filter((n) => !nums.includes(n)))
    return sock.sendMessage(m.chat, { text: `🔊 ${nums.map((n) => '@' + n).join(', ')} di-unmute.`, mentions: targets }, { quoted: m.msg })
  }
}
