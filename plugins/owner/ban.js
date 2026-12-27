// Ban global (owner): user yang di-ban diabaikan bot di semua chat.
//   .ban @user | (reply) | 628xx    .unban ...    .listban
import mod from '../../lib/group/moderation.js'

export default {
  platform: 'whatsapp',
  name: 'ban',
  alias: ['unban', 'listban'],
  category: 'owner',
  owner: true,
  desc: 'Ban/unban user dari bot (.ban, .unban, .listban)',

  async run({ sock, m, command, args, reply, prefix }) {
    if (command === 'listban') {
      const b = mod.getBanned()
      if (!b.length) return reply('Tidak ada user yang di-ban.')
      return sock.sendMessage(m.chat, { text: `*USER DI-BAN* (${b.length})\n\n` + b.map((n, i) => `${i + 1}. @${n}`).join('\n'), mentions: b.map((n) => n + '@s.whatsapp.net') }, { quoted: m.msg })
    }
    let targets = mod.targetsOf(m, args)
    if (!targets.length && !m.isGroup) targets = [m.chat]
    if (!targets.length) return reply(`Tag/reply user atau tulis nomor.\nContoh: ${prefix}${command} 62812xxxx`)
    const nums = targets.map(mod.num)
    const owners = [].concat(global.owner || []).map(String)
    if (command === 'ban' && nums.some((n) => owners.includes(n))) return reply('Tidak bisa pada owner.')

    if (command === 'ban' || command === 'unban') {
      const res = nums.map((n) => (command === 'ban' ? mod.ban(n) : mod.unban(n)))
      const done = nums.filter((_, i) => res[i])
      if (!done.length) return reply(command === 'ban' ? '❌ User sudah di-ban.' : '❌ User tidak ada di daftar ban.')
      return sock.sendMessage(m.chat, { text: `${command === 'ban' ? '🚫 Di-ban' : '✅ Di-unban'}: ${done.map((n) => '@' + n).join(', ')}`, mentions: targets }, { quoted: m.msg })
    }
  }
}
