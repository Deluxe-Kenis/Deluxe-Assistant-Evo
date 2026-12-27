// Anti kata kasar (port Haimiya MD).
//   .antitoxic on|off | delete|kick | limit <n>
//   .listtoxic            -> daftar kata (admin)
//   .addtoxic <kata> / .deltoxic <kata>  -> kelola daftar kata (owner)
// Enforce: lib/group/moderation.js. Admin grup & owner bebas. Bot harus admin.
import mod from '../../lib/group/moderation.js'

export default {
  platform: 'whatsapp',
  name: 'antitoxic',
  alias: ['antikasar', 'addtoxic', 'deltoxic', 'listtoxic'],
  category: 'group',
  group: true,
  desc: 'Anti kata kasar (.antitoxic on|off, delete|kick, limit n)',

  async run({ sock, m, command, text, reply, isOwner, prefix }) {
    if (command === 'listtoxic') return reply(`*DAFTAR KATA TOXIC* (${mod.getToxic().length})\n\n${mod.getToxic().join(', ') || '-'}`)
    if (command === 'addtoxic' || command === 'deltoxic') {
      if (!isOwner) return reply('Khusus owner.')
      const w = text.trim().toLowerCase()
      if (!w) return reply(`Contoh: ${prefix}${command} kata`)
      const ok = command === 'addtoxic' ? mod.addToxic(w) : mod.delToxic(w)
      return reply(ok ? `✅ "${w}" ${command === 'addtoxic' ? 'ditambahkan' : 'dihapus'}.` : `❌ "${w}" ${command === 'addtoxic' ? 'sudah ada' : 'tidak ditemukan'}.`)
    }
    const [a, b] = text.trim().toLowerCase().split(/\s+/)
    const cfg = mod.getFeature(m.chat, 'antitoxic')
    const status = () => [
      `*ANTITOXIC* — ${cfg.on ? '🟢 aktif' : '⚪ nonaktif'}`,
      `• Aksi  : ${cfg.action === 'kick' ? `hapus + kick (setelah ${cfg.limit}x)` : 'hapus pesan + peringatan'}`,
      '', `${prefix}antitoxic on|off`, `${prefix}antitoxic delete | kick`, `${prefix}antitoxic limit <angka>`, `${prefix}listtoxic`
    ].join('\n')
    const patch = { on: { on: true }, off: { on: false }, delete: { action: 'delete' }, hapus: { action: 'delete' }, kick: { action: 'kick' } }[a]
    const lim = a === 'limit' && /^\d+$/.test(b || '') ? { limit: Math.min(Math.max(+b, 1), 10) } : null
    if (!patch && !lim) return reply(status())
    const check = await mod.requireAdmin(sock, m, isOwner)
    if (check.error) return reply(`❌ ${check.error}`)
    const next = mod.setFeature(m.chat, 'antitoxic', patch || lim)
    let msg = `✅ Antitoxic ${next.on ? 'aktif' : 'nonaktif'} • aksi ${next.action === 'kick' ? `kick (${next.limit}x)` : 'hapus pesan'}.`
    if (next.on && !check.botAdmin) msg += '\n\n⚠️ Bot belum jadi admin grup, jadikan admin dulu.'
    return reply(msg)
  }
}
