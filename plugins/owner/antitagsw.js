// cr: Haimiya MD
/*
 * Plugin : antitagsw — lindungi bot dari orang yang menandai (tag) nomor bot di status WhatsApp.
 * Pakai  : .antitagsw            -> lihat status
 *          .antitagsw on|off     -> nyalakan / matikan (berlaku global, semua chat pribadi)
 *          .antitagsw block      -> pengirim tag langsung diblokir   [bawaan]
 *          .antitagsw warn       -> hanya diperingatkan (maks 1x per jam per orang)
 * Syarat : khusus owner. Owner tidak pernah terkena.
 * Enforce: lib/group/guard.js (enforceDm, dipanggil dari handler.js untuk chat pribadi).
 */
import guard from '../../lib/group/guard.js'

export default {
  platform: 'whatsapp',
  name: 'antitagsw',
  alias: ['antitagstatus', 'antitagswkick'],
  category: 'group',
  desc: 'Anti tag grup ke status WA (grup: .antitagsw on|off, delete|kick) / blokir yang tag bot (chat pribadi, owner)',

  async run({ sock, m, text, reply, prefix, isOwner, command }) {
    let arg = text.trim().toLowerCase().replace(/\s+/g, ' ')
    const withAdmin = m.isGroup && /^on (--|—) ?admin$/.test(arg)
    if (withAdmin) arg = 'on'

    // ── Di GRUP: per grup, khusus admin grup / owner ──
    if (m.isGroup) {
      const cfg = guard.get(m.chat, 'antitagsw')
      const status = () => [
        `*ANTITAGSW GRUP* — ${cfg.on ? '🟢 aktif' : '⚪ nonaktif'}`,
        `• Aksi : ${cfg.action === 'kick' ? 'hapus + peringatan 3x lalu kick' : 'hapus pesan'}`,
        '',
        `• Kena : ${cfg.admin ? 'semua anggota termasuk admin' : 'non-admin saja'}`,
        `${prefix}antitagsw on|off`,
        `${prefix}antitagsw on --admin`,
        `${prefix}antitagsw delete | kick`,
        `${prefix}antitagswkick  (langsung aktif mode kick)`,
        '',
        'Menghapus pesan "tag grup ke status WA". Owner bot tidak terkena; admin grup hanya kena di mode --admin. Bot harus admin.'
      ].join('\n')
      if (/^test( |$)/.test(arg)) {
        const chk = await guard.requireAdmin(sock, m, isOwner)
        if (chk.error) return reply(`❌ ${chk.error}`)
        const n = arg.split(' ')[1]
        const min = n === 'off' ? 0 : Math.min(Math.max(parseInt(n) || 5, 1), 30)
        guard.setTest(m.chat, min)
        return reply(min ? `🧪 Mode tes aktif ${min} menit. Owner/admin ikut kena (hanya hapus pesan, tanpa kick). Pastikan .antitagsw on dan bot admin. Matikan: ${prefix}antitagsw test off` : '🧪 Mode tes dimatikan.')
      }
      let patch = { on: { on: true, admin: withAdmin }, off: { on: false }, delete: { action: 'delete' }, hapus: { action: 'delete' }, kick: { action: 'kick', on: true } }[arg]
      if (command === 'antitagswkick' && !arg) patch = { action: 'kick', on: true }
      if (command === 'antitagswkick' && arg === 'off') patch = { on: false }
      if (!patch) {
        const meta = await sock.groupMetadata(m.chat).catch(() => null)
        const botAdm = meta ? (guard.botIsAdmin(sock, meta) ? '✅ ya' : '❌ BUKAN admin (pesan tidak bisa dihapus)') : '?'
        return reply(status() + `\n\nBot admin grup: ${botAdm}`)
      }
      const check = await guard.requireAdmin(sock, m, isOwner)
      if (check.error) return reply(`❌ ${check.error}`)
      const next = guard.set(m.chat, 'antitagsw', patch)
      let msg = `✅ Antitagsw ${next.on ? 'aktif' : 'nonaktif'} • aksi ${next.action === 'kick' ? 'hapus + peringatan 3x lalu kick' : 'hapus pesan'}.`
      if (next.on && !check.botAdmin) msg += '\n\n⚠️ Bot belum jadi admin grup, jadi belum bisa menghapus pesan. Jadikan bot admin dulu.'
      return reply(msg)
    }

    // ── Di CHAT PRIBADI: global, khusus owner (orang yang tag nomor bot di status) ──
    if (!isOwner) return reply('❌ Di chat pribadi khusus owner bot. Untuk grup, pakai perintah ini di dalam grup.')
    const status = () => {
      const c = guard.getGlobal()
      return [
        `*ANTITAGSW (CHAT PRIBADI)* — ${c.on ? '🟢 aktif' : '⚪ nonaktif'}`,
        `• Aksi : ${c.action === 'warn' ? 'peringatan' : 'blokir'}`,
        '',
        `${prefix}antitagsw on|off`,
        `${prefix}antitagsw block | warn`,
        '',
        'Berlaku untuk orang yang menandai nomor bot di status. Owner tidak terkena.',
        'Untuk anti tag status di grup, jalankan perintah ini di dalam grup.'
      ].join('\n')
    }
    const map = { on: { on: true }, off: { on: false }, block: { action: 'block' }, blokir: { action: 'block' }, warn: { action: 'warn' } }
    if (!map[arg]) return reply(status())
    const c = guard.setGlobal(map[arg])
    return reply(`✅ Antitagsw ${c.on ? 'aktif' : 'nonaktif'} • aksi ${c.action === 'warn' ? 'peringatan' : 'blokir'}.`)
  }
}
