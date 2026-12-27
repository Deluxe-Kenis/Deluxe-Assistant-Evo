// Perintah dasar owner: restart, join, leave, block, unblock, setbio
import _m158 from '../../lib/util.js'
const { digits } = _m158
import access from '../../lib/access.js'

const LINK = /chat\.whatsapp\.com\/([0-9A-Za-z]{20,24})/i

export default {
  name: 'restart',
  alias: ['join', 'leave', 'keluar', 'block', 'unblock', 'setbio'],
  category: 'owner',
  owner: true,
  platform: 'whatsapp',
  desc: 'Dasar owner: restart, join, leave, block, unblock, setbio',

  async run({ sock, m, command, args, text, reply, prefix, isGroup }) {
    switch (command) {
      case 'restart': {
        await reply('♻️ Restart... (butuh panel/pm2 dengan auto-restart agar bot hidup lagi)')
        setTimeout(() => process.exit(0), 1500)
        return
      }
      case 'join': {
        const mt = (text || m.quoted?.text || '').match(LINK)
        if (!mt) return reply(`Contoh: ${prefix}join https://chat.whatsapp.com/xxxxxxxx`)
        try {
          const id = await sock.groupAcceptInvite(mt[1])
          return reply(`✅ Berhasil join${id ? ': ' + id : ''}`)
        } catch (e) { return reply('Gagal join: ' + (e.message || e)) }
      }
      case 'leave': case 'keluar': {
        if (!isGroup) return reply('Perintah ini hanya di dalam grup.')
        await reply('👋 Bot keluar dari grup ini.')
        return sock.groupLeave(m.chat)
      }
      case 'block': case 'unblock': {
        const t = await access.resolveTarget(sock, m, args)
        const jid = t ? `${t.num}@s.whatsapp.net` : (!isGroup ? m.chat : null)
        if (!jid) return reply(`Reply / @tag / tulis nomor. Contoh: ${prefix}${command} 62812xxxx`)
        if (access.isOwner([jid]) && command === 'block') return reply('Tidak bisa memblokir owner.')
        await sock.updateBlockStatus(jid, command)
        return reply(`✅ ${command === 'block' ? 'Blokir' : 'Buka blokir'}: wa.me/${digits(jid)}`)
      }
      case 'setbio': {
        if (!text) return reply(`Contoh: ${prefix}setbio Bot aktif 24 jam`)
        await sock.updateProfileStatus(text)
        return reply('✅ Bio bot diganti.')
      }
    }
  }
}
