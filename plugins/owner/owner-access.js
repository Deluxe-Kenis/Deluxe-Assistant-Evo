// .addowner / .delowner / .listowner / .addprem / .delprem / .listprem / .cekprem
// Target: reply pesan, @tag, atau nomor (62xxx). Premium: tambah durasi, mis. .addprem 62812xxx 30d
import access from '../../lib/access.js'
import _m150 from '../../lib/util.js'
const { digits } = _m150

const OWNER_CMDS = ['addowner', 'delowner', 'listowner']
const PREM_CMDS = ['addprem', 'delprem', 'listprem']

export default {
  name: 'addowner',
  alias: [...OWNER_CMDS.slice(1), ...PREM_CMDS, 'cekprem', 'premlist', 'ownerlist'],
  category: 'owner',
  desc: 'Kelola owner & premium (addowner, delowner, addprem, delprem, listprem, cekprem)',

  async run({ sock, m, command, args, reply, prefix, isOwner }) {
    const tg = sock.platform === 'telegram'
    const who = (n) => (tg ? `ID ${n}` : `wa.me/${n}`)
    // .cekprem boleh untuk semua orang
    if (command === 'cekprem') {
      const ids = [m.sender, ...m.altIds]
      if (access.isOwner(ids)) return reply('👑 Kamu *owner* (akses penuh, tanpa batas).')
      const info = access.premiumExpiry(ids)
      if (info && access.isPremium(ids)) return reply(`💎 Kamu *premium*\nBerlaku sampai: ${access.fmtExpiry(info.exp)}`)
      return reply('Kamu bukan premium.')
    }
    if (!isOwner) return reply(global.mess?.owner || 'Fitur ini khusus owner.')

    if (command === 'listowner' || command === 'ownerlist') {
      const base = access.baseOwners(), extra = access.read().owners.map(digits)
      const line = (n, tag) => `• ${who(n)}${tag}`
      return reply(`👑 *DAFTAR OWNER*\n\n${base.map((n) => line(n, ' (settings)')).join('\n') || '-'}\n${extra.map((n) => line(n, '')).join('\n')}`.trim())
    }
    if (command === 'listprem' || command === 'premlist') {
      const list = access.listPremium()
      if (!list.length) return reply('Belum ada user premium.')
      return reply(`💎 *DAFTAR PREMIUM* (${list.length})\n\n${list.map(([n, e], i) => `${i + 1}. ${who(n)}\n   ⏳ ${access.fmtExpiry(e)}`).join('\n')}`)
    }

    const t = await access.resolveTarget(sock, m, args)
    if (!t) {
      const ex = command === 'addprem' ? `${prefix}addprem 62812xxxx 30d` : `${prefix}${command} 62812xxxx`
      return reply(`Reply pesan orangnya, @tag, atau tulis nomor/ID-nya.\nContoh: ${ex}${command === 'addprem' ? '\nDurasi: 12j, 7d, 2w, 1b (bulan), 1y. Kosong = permanen.' : ''}`)
    }
    const { num } = t
    if (t.lid) return reply('Nomor/ID tidak terbaca dari tag. Reply pesannya atau tulis langsung, mis. ' + `${prefix}${command} 62812xxxx`)

    switch (command) {
      case 'addowner':
        return reply(access.addOwner(num) ? `✅ ${who(num)} sekarang *owner*.` : `${who(num)} sudah jadi owner.`)
      case 'delowner':
        if (access.baseOwners().includes(num)) return reply('Owner utama dari settings.js tidak bisa dihapus lewat chat. Ubah di settings.js / .set owner.')
        return reply(access.delOwner(num) ? `✅ ${who(num)} dihapus dari owner.` : 'Nomor itu bukan owner tambahan.')
      case 'addprem': {
        const dur = t.rest.join(' ').trim()
        let ms = 0
        if (dur && !/^(perm|permanen|forever|selamanya)$/i.test(dur)) {
          ms = access.parseDuration(dur)
          if (!ms) return reply('Durasi tidak valid. Contoh: 12j, 7d, 2w, 1b, 1y, atau kosong untuk permanen.')
        }
        const exp = access.addPremium(num, ms)
        return reply(`💎 ${who(num)} sekarang *premium*\nBerlaku: ${access.fmtExpiry(exp)}`)
      }
      case 'delprem':
        return reply(access.delPremium(num) ? `✅ Premium ${who(num)} dicabut.` : 'Nomor itu bukan premium.')
    }
  }
}
