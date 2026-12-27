// cr: Haimiya MD — wajib join saluran WhatsApp sebelum pakai bot (lalu wajib .daftar, yang sudah ada).
//   .wajibjoin                       -> status
//   .wajibjoin on | off              -> nyalakan / matikan
//   .wajibjoin link <url> [url2]     -> set link saluran (maks 2 tombol); tanpa ini dipakai global.linkChannel
//   .wajibjoin ttl <hari>            -> konfirmasi kedaluwarsa setelah N hari (bawaan 3, 0 = tidak pernah)
//   .wajibjoin reset <nomor>         -> suruh user itu konfirmasi join lagi
//   .sudahjoin                       -> (user) konfirmasi sudah join
import config from '../../lib/config.js'
import gate from '../../lib/joingate.js'

const wajibjoin = {
  platform: 'whatsapp',
  name: 'wajibjoin',
  alias: ['forcejoin', 'requirejoin'],
  category: 'owner',
  owner: true,
  desc: 'Wajib join saluran WA sebelum pakai bot (.wajibjoin on|off|link)',

  async run({ args, reply, prefix }) {
    const a = String(args[0] || '').toLowerCase()
    const ls = gate.links()
    if (a === 'on' || a === 'off') {
      if (a === 'on' && !ls.length) return reply(`❌ Link saluran belum diatur.\nSet dulu: ${prefix}wajibjoin link https://whatsapp.com/channel/xxxx`)
      config.set('requireJoin', a === 'on')
      return reply(a === 'on' ? '✅ Wajib join saluran *aktif*. User baru harus konfirmasi join dulu, lalu .daftar.' : '❌ Wajib join saluran *dimatikan*.')
    }
    if (a === 'link') {
      const urls = args.slice(1).filter((u) => /^https?:\/\/whatsapp\.com\/channel\/\S+/i.test(u)).slice(0, 2)
      if (!urls.length) return reply(`Contoh: ${prefix}wajibjoin link https://whatsapp.com/channel/xxxxxxxx`)
      config.set('joinLinks', urls)
      return reply(`✅ Link saluran disimpan:\n${urls.join('\n')}`)
    }
    if (a === 'ttl') {
      const d = parseInt(args[1])
      if (!Number.isFinite(d) || d < 0 || d > 365) return reply(`Contoh: ${prefix}wajibjoin ttl 3  (0 = tidak pernah kedaluwarsa)`)
      config.set('joinTtlDays', d)
      return reply(d ? `✅ Konfirmasi join berlaku *${d} hari*, setelah itu user diminta tekan "Sudah Join" lagi.` : '✅ Konfirmasi join tidak akan kedaluwarsa.')
    }
    if (a === 'reset') {
      const n = String(args[1] || '').replace(/\D/g, '')
      if (!n) return reply(`Contoh: ${prefix}wajibjoin reset 6281234567890`)
      return reply(gate.reset(n + '@s.whatsapp.net') ? '✅ Status join user direset.' : 'User itu belum tercatat.')
    }
    return reply(`*▢ WAJIB JOIN SALURAN*\nStatus : ${gate.isOn() ? '🟢 aktif' : '⚪ nonaktif'}\nSaluran: ${ls.length ? '\n' + ls.join('\n') : '_belum diatur_'}\nTerkonfirmasi: ${gate.count()} user · berlaku ${gate.ttlDays() || '∞'} hari\n\n${prefix}wajibjoin on | off\n${prefix}wajibjoin link <url> [url2]\n${prefix}wajibjoin ttl <hari>\n${prefix}wajibjoin reset <nomor>\n\n_Catatan: WhatsApp tidak bisa mengecek follow/unfollow otomatis; konfirmasi user kedaluwarsa sesuai ttl lalu diminta lagi._`)
  }
}

const sudahjoin = {
  platform: 'whatsapp',
  name: 'sudahjoin',
  alias: ['verifjoin', 'sudahjoinsaluran'],
  category: 'main',
  desc: 'Konfirmasi sudah join saluran bot',

  async run({ m, reply, prefix }) {
    if (!gate.isOn()) return reply('ℹ️ Wajib join saluran sedang tidak aktif, kamu bisa langsung pakai bot.')
    if (gate.isJoined([m.sender, ...m.altIds])) return reply(`✅ Kamu sudah terkonfirmasi.\nLanjut daftar dengan ${prefix}daftar nama, umur`)
    gate.markJoined([m.sender, ...m.altIds])
    return reply(`✅ Terima kasih sudah join saluran!\nSekarang daftar dulu: *${prefix}daftar nama, umur*\nContoh: ${prefix}daftar Budi, 18`)
  }
}

export default [wajibjoin, sudahjoin]
