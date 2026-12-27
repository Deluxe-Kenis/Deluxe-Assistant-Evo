// cr: haimiya md saca
// group/antistikerranjau — Anti Sticker Ranjau (JoooTzyh / Lulli Bot): .antistikerranjau on|off|status
// Berbeda dengan .antisticker bawaan (hapus SEMUA stiker): yang ini hanya menghapus stiker yang didaftarkan lewat .blstik.
const R = require('../../haimiya/lib/stickerranjau.js')

module.exports = {
  name: 'antistikerranjau',
  command: ['antistikerranjau', 'antistickerranjau', 'stikerranjau', 'antistiker'],
  category: 'group',
  desc: 'Anti Sticker Ranjau: hapus otomatis stiker yang masuk blacklist (.blstik)',
  usage: '.antistikerranjau on / off / status',
  group: true,
  admin: true,
  botAdmin: true,
  run: async ({ from, args, prefix, command, reply }) => {
    const a = String(args[0] || 'status').toLowerCase()
    const cur = R.isOn(from)
    if (['status', 'cek', 'check'].includes(a))
      return reply(`*STATUS ANTI STICKER RANJAU*\n\n• Status: *${cur ? 'AKTIF' : 'NONAKTIF'}*\n• Sumber blacklist: *blstik* (${R.read().length} stiker)\n• Tindakan: *Hapus otomatis*\n\nGunakan *${prefix}${command} on* untuk mengaktifkan atau *${prefix}${command} off* untuk menonaktifkan.`)
    if (!['on', 'off'].includes(a))
      return reply(`✗ Format tidak valid.\n\n• *${prefix}${command} on*\n• *${prefix}${command} off*\n• *${prefix}${command} status*`)
    const en = a === 'on'
    if (cur === en) return reply(`✗ Anti Sticker Ranjau sudah ${en ? 'aktif' : 'nonaktif'}.`)
    R.setOn(from, en)
    return reply(`✓ *Anti Sticker Ranjau berhasil ${en ? 'diaktifkan' : 'dinonaktifkan'}.*\n\n` + (en ? `Stiker yang sudah dimasukkan ke blacklist menggunakan *${prefix}blstik* akan dihapus otomatis di grup ini.` : 'Stiker tidak akan dihapus otomatis sampai fitur ini diaktifkan kembali.'))
  }
}
