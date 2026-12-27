// Hapus pesan orang lain di grup tanpa perlu admin (ghost delete). Reply pesan target, lalu kirim .dmsg
// Ada pembatas burst per grup, dan pesan perintah ikut dihapus.
// Opsi (database/config.json atau settings.js): dmsg: { ghostDelay: 100, ghostBurst: 10, ghostBurstWindow: 10000 }
import gd from '../../lib/ghostdel.js'
import config from '../../lib/config.js'

export default {
  platform: 'whatsapp',
  name: 'dmsg',
  alias: ['deletefake', 'delmsg'],
  category: 'owner',
  owner: true,
  group: true,
  desc: 'Hapus pesan orang lain di grup tanpa admin (reply pesan target)',

  async run({ sock, m, reply }) {
    const targetId = m.quoted?.id
    const cmdId = m.key?.id
    if (!targetId) return reply('✗ Reply pesan yang ingin dihapus.')
    if (!cmdId) return reply('✗ ID pesan perintah tidak ditemukan; proses dibatalkan.')
    if (targetId === cmdId) return reply('✗ Pesan target tidak boleh sama dengan pesan perintah.')

    const o = gd.opts({ dmsg: config.get('dmsg') })
    if (gd.limited(m.chat, o)) return reply(`✗ Ghost delete sedang dibatasi (${o.ghostBurst}x per ${o.ghostBurstWindow / 1000} detik). Pesan target tidak dihapus.`)

    try {
      await gd.ghostDelete(sock, m.chat, targetId, { dmsg: config.get('dmsg') })
      gd.mark(m.chat, o)
    } catch (err) {
      console.log('[dmsg:target]', err)
      return reply(`✗ Gagal menghapus pesan target: ${err?.message || err}`)
    }
    // pesan perintah ikut dihapus (kegagalan di sini tidak dianggap error)
    try { await gd.ghostDelete(sock, m.chat, cmdId, { dmsg: config.get('dmsg') }) } catch (err) { console.log('[dmsg:command]', err?.message || err) }
  }
}
