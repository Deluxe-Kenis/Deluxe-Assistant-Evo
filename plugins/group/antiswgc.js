// cr: Haimiya MD
/*
 * Plugin : antiswgc — hapus status grup (SWGC) & tag grup di status WhatsApp ("SW grup").
 * Pakai  : .antiswgc            -> lihat status
 *          .antiswgc on|off     -> nyalakan (admin grup bebas) / matikan
 *          .antiswgc on --admin -> nyalakan, admin grup ikut kena (tanpa kick)
 *          .antiswgc delete     -> hapus pesan tag status saja   [bawaan]
 *          .antiswgc kick       -> hapus pesan + keluarkan pengirim
 * Syarat : perintah khusus admin grup / owner. Bot HARUS jadi admin grup.
 * Aksi   : hapus status, tegur pelaku, tutup grup 3 detik.
 * Bebas  : owner bot, serta admin grup (kecuali mode --admin).
 * Enforce: lib/group/guard.js (dipanggil dari handler.js untuk tiap pesan grup).
 */
import guard from '../../lib/group/guard.js'

export default {
  platform: 'whatsapp',
  name: 'antiswgc',
  alias: ['antiswgrup', 'antistatusgc'],
  category: 'group',
  group: true,
  desc: 'Anti SWGC & tag grup di status (.antiswgc on|on --admin|off, delete|kick)',

  async run({ sock, m, text, reply, isOwner, prefix }) {
    let arg = text.trim().toLowerCase().replace(/\s+/g, ' ')
    const withAdmin = /^on (--|—) ?admin$/.test(arg) // HP sering mengubah -- jadi —
    if (withAdmin) arg = 'on'
    const cfg = guard.get(m.chat, 'antiswgc')
    const status = () => [
      `*ANTISWGC* — ${cfg.on ? '🟢 aktif' : '⚪ nonaktif'}`,
      `• Aksi : ${cfg.action === 'kick' ? 'hapus + kick' : 'hapus pesan'} + tutup grup 3 detik`,
      `• Kena : ${cfg.admin ? 'semua anggota termasuk admin' : 'non-admin saja'}`,
      '',
      `${prefix}antiswgc on|off`,
      `${prefix}antiswgc on --admin`,
      `${prefix}antiswgc delete | kick`,
      '',
      `Owner bot tidak terkena; admin grup hanya kena di mode --admin. Mau tes dari akun owner/admin: ${prefix}antiswgc test [menit]. Bot harus admin.`
    ].join('\n')
    if (arg === 'debug' || arg === 'debug on' || arg === 'debug off') {
      if (!isOwner) return reply('❌ Khusus owner bot.')
      global.swgcDebug = arg === 'debug' ? !global.swgcDebug : arg === 'debug on'
      return reply(`🛠️ Debug antiswgc ${global.swgcDebug ? 'aktif' : 'nonaktif'}. Log ada di console: ${global.swgcDebug ? 'tiap pesan grup dicatat (tipe + key pesan). Kirim SW grup lalu lihat baris [antiswgc]' : '-'}`)
    }
    if (/^test( |$)/.test(arg)) {
      const chk = await guard.requireAdmin(sock, m, isOwner)
      if (chk.error) return reply(`❌ ${chk.error}`)
      const n = arg.split(' ')[1]
      const min = n === 'off' ? 0 : Math.min(Math.max(parseInt(n) || 5, 1), 30)
      guard.setTest(m.chat, min)
      return reply(min ? `🧪 Mode tes aktif ${min} menit. Owner/admin ikut kena (hanya hapus pesan, tanpa kick). Pastikan .antiswgc on dan bot admin, lalu tag grup ke status. Matikan: ${prefix}antiswgc test off` : '🧪 Mode tes dimatikan.')
    }
    if (!arg || arg === 'status') {
      const meta = await sock.groupMetadata(m.chat).catch(() => null)
      const botAdm = meta ? (guard.botIsAdmin(sock, meta) ? '✅ ya' : '❌ BUKAN admin (pesan tidak bisa dihapus)') : '?'
      return reply(status() + `\n\nBot admin grup: ${botAdm}${guard.testActive(m.chat) ? '\n🧪 Mode tes: aktif' : ''}`)
    }

    const map = { on: { on: true, admin: withAdmin }, off: { on: false }, delete: { action: 'delete' }, hapus: { action: 'delete' }, kick: { action: 'kick' } }
    if (!map[arg]) return reply(status())

    const check = await guard.requireAdmin(sock, m, isOwner)
    if (check.error) return reply(`❌ ${check.error}`)
    const next = guard.set(m.chat, 'antiswgc', map[arg])
    let msg = `✅ Antiswgc ${next.on ? 'aktif' : 'nonaktif'} • aksi ${next.action === 'kick' ? 'hapus + kick' : 'hapus pesan'}.`
    if (next.on) msg += `\nBerlaku untuk ${next.admin ? 'semua anggota, termasuk admin' : 'non-admin'}.`
    if (next.on && !check.botAdmin) msg += '\n\n⚠️ Bot belum jadi admin grup, jadi belum bisa menghapus pesan. Jadikan bot admin dulu.'
    return reply(msg)
  }
}
