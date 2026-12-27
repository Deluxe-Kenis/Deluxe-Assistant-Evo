// Jadwal otomatis buka/tutup grup (port Haimiya MD).
//   .setclosetime 22:00 [| pesan]   .setopentime 05:00 [| pesan]   .cekjadwal   .resetjadwal
import mod from '../../lib/group/moderation.js'
import ex from '../../lib/group/extras.js'

const HM = /^([01]\d|2[0-3]):[0-5]\d$/

export default {
  platform: 'whatsapp',
  name: 'setclosetime',
  alias: ['setopentime', 'cekjadwal', 'resetjadwal'],
  category: 'group',
  group: true,
  desc: 'Jadwal tutup/buka grup otomatis (.setclosetime 22:00, .setopentime 05:00, .cekjadwal, .resetjadwal)',
  init() { ex.startScheduler() },

  async run({ sock, m, command, text, reply, isOwner, prefix }) {
    if (command === 'cekjadwal') {
      const j = ex.jadwalOf(m.chat) || {}
      const meta = await sock.groupMetadata(m.chat).catch(() => null)
      return reply(`╭─❏ *Jadwal Grup*\n│▣ Tutup : ${j.closeTime || '❌ Belum diatur'}\n│▣ Buka  : ${j.openTime || '❌ Belum diatur'}\n│▣ Status: ${meta?.announce ? '🔒 TERTUTUP' : '🔓 TERBUKA'}\n╰──────────❏`)
    }
    const check = await mod.requireAdmin(sock, m, isOwner)
    if (check.error) return reply(`❌ ${check.error}`)
    if (command === 'resetjadwal') return reply(ex.resetJadwal(m.chat) ? '✅ Jadwal grup direset.' : '❌ Tidak ada jadwal untuk grup ini.')
    if (!check.botAdmin) return reply('❌ Bot harus jadi admin agar bisa membuka/menutup grup.')

    const [jam, ...rest] = String(text || '').split('|')
    const hm = (jam || '').trim()
    if (!hm) return reply(`Contoh: ${prefix}${command} ${command === 'setopentime' ? '05:00' : '22:00'}\nPesan custom (opsional): ${prefix}${command} 22:00 | Waktunya istirahat`)
    if (!HM.test(hm)) return reply('❌ Format jam salah. Pakai HH:MM, contoh 05:00 (WIB).')
    const msg = rest.join('|').trim()
    const open = command === 'setopentime'
    ex.setJadwal(m.chat, { [open ? 'openTime' : 'closeTime']: hm, ...(msg ? { [open ? 'openMessage' : 'closeMessage']: msg } : {}), [open ? 'lastOpen' : 'lastClose']: null })
    return reply(`✅ ${open ? 'Buka' : 'Tutup'} grup otomatis diset jam ${hm} WIB setiap hari.`)
  }
}
