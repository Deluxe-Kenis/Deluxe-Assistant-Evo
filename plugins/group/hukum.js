// Hukum user: semua pesannya di grup dihapus bot (port Haimiya MD). Bot harus admin.
//   .hukum @user | reply | nomor   .unhukum @user   .listhukum
import mod from '../../lib/group/moderation.js'
import ex from '../../lib/group/extras.js'

export default {
  platform: 'whatsapp',
  name: 'hukum',
  alias: ['unhukum', 'listhukum'],
  category: 'group',
  group: true,
  desc: 'Hukum member: pesannya otomatis dihapus (.hukum @user, .unhukum @user, .listhukum)',

  async run({ sock, m, command, args, reply, isOwner, prefix }) {
    const check = await mod.requireAdmin(sock, m, isOwner)
    if (check.error) return reply(`❌ ${check.error}`)
    const send = (text, jids = []) => sock.sendMessage(m.chat, { text, mentions: jids }, { quoted: m.msg })

    if (command === 'listhukum') {
      const list = ex.listHukum(m.chat)
      if (!list.length) return reply('📋 Belum ada yang dihukum di grup ini.')
      return send(`*DAFTAR HUKUMAN* (${list.length})\n\n${list.map((n, i) => `${i + 1}. @${n}`).join('\n')}`, list.map((n) => n + '@s.whatsapp.net'))
    }
    const targets = mod.targetsOf(m, args)
    if (!targets.length) return reply(`Tag, reply, atau tulis nomor target.\nContoh: ${prefix}${command} @user`)
    const nums = targets.map(mod.num)

    if (command === 'unhukum') {
      const freed = nums.filter((n) => ex.removeHukum(m.chat, n))
      if (!freed.length) return reply('ℹ️ User itu memang tidak sedang dihukum.')
      return send(`✅ ${freed.map((n) => '@' + n).join(', ')} bebas dari hukuman.`, freed.map((n) => n + '@s.whatsapp.net'))
    }
    if (!check.botAdmin) return reply('❌ Jadikan bot admin dulu supaya bisa menghapus pesan.')
    const me = [sock.user?.id, sock.user?.lid].map(mod.num)
    if (nums.some((n) => me.includes(n))) return reply('❌ Tidak bisa menghukum bot sendiri.')
    if (nums.some((n) => ex.idsOf(m).includes(n))) return reply('❌ Tidak bisa menghukum diri sendiri.')
    const added = nums.filter((n) => ex.addHukum(m.chat, n, mod.num(m.sender)))
    if (!added.length) return reply('⚠️ User itu sudah dihukum.')
    return send(`🔨 ${added.map((n) => '@' + n).join(', ')} *dihukum*.\nSemua pesannya akan dihapus bot sampai di-${prefix}unhukum.`, added.map((n) => n + '@s.whatsapp.net'))
  }
}
