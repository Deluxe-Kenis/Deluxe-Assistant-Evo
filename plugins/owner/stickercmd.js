/*
 * Plugin : stickercmd — jadikan stiker sebagai shortcut perintah (gaya reze).
 *   .setcmd <perintah>   (reply stiker)  contoh: .setcmd menu  /  .setcmd play dewa 19
 *   .delcmd              (reply stiker)  hapus
 *   .listcmd                             daftar stiker-perintah
 *   .lockcmd / .unlockcmd (reply stiker) kunci agar tidak bisa diubah/dihapus
 * Cara kerja: saat stiker itu dikirim siapa pun, bot menjalankan perintahnya
 * seolah pengirim mengetik .<perintah> (hak akses pengirim tetap berlaku).
 * Hook-nya ada di handler.js (lib/stickercmd).
 */
import sc from '../../lib/stickercmd.js'

export default {
  platform: 'whatsapp',
  name: 'setcmd',
  alias: ['addcmdsticker', 'setsticker', 'stickeradd', 'delcmd', 'delcmdsticker', 'listcmd', 'lockcmd', 'unlockcmd'],
  category: 'owner',
  owner: true,
  desc: 'Stiker jadi shortcut perintah (.setcmd, .delcmd, .listcmd, .lockcmd)',

  async run({ m, command, text, prefix, reply }) {
    if (command === 'listcmd') {
      const all = sc.list()
      if (!all.length) return reply(`Belum ada stiker-perintah.\nTambah: reply stiker lalu ${prefix}setcmd <perintah>`)
      return reply(`*DAFTAR STIKER-PERINTAH* (${all.length})\n\n` + all.map(([h, v], i) => `${i + 1}. ${v.locked ? '🔒 ' : ''}${prefix}${v.text}  _(${h.slice(0, 8)})_`).join('\n'))
    }

    const hash = m.quoted ? sc.hashOf(m.quoted.message) : null
    if (!hash) return reply(`Reply *stiker* dengan ${prefix}${command}${command === 'setcmd' || /^(addcmdsticker|setsticker|stickeradd)$/.test(command) ? ' <perintah>' : ''}`)
    const cur = sc.get(hash)

    if (command === 'delcmd' || command === 'delcmdsticker') {
      if (!cur) return reply('❌ Stiker ini belum terdaftar.')
      if (cur.locked) return reply('🔒 Stiker ini terkunci. Buka dulu dengan ' + prefix + 'unlockcmd.')
      sc.del(hash)
      return reply('✅ Stiker-perintah dihapus.')
    }

    if (command === 'lockcmd' || command === 'unlockcmd') {
      if (!cur) return reply('❌ Stiker ini belum terdaftar.')
      sc.setLock(hash, command === 'lockcmd')
      return reply(command === 'lockcmd' ? '🔒 Stiker dikunci.' : '🔓 Stiker dibuka.')
    }

    // setcmd & alias
    let cmd = String(text || '').trim()
    for (const p of [prefix, '.']) if (p && cmd.startsWith(p)) { cmd = cmd.slice(p.length).trim(); break }
    if (!cmd) return reply(`Contoh: reply stiker lalu ketik\n${prefix}${command} menu\n${prefix}${command} play dewa 19`)
    if (/^(setcmd|addcmdsticker|setsticker|stickeradd)\b/i.test(cmd)) return reply('❌ Tidak boleh memakai perintah pengatur stiker itu sendiri.')
    if (cur?.locked) return reply('🔒 Stiker ini terkunci, tidak bisa diubah.')
    sc.set(hash, { text: cmd, creator: m.sender })
    return reply(`✅ Stiker ini sekarang menjalankan *${prefix}${cmd}*`)
  }
}
