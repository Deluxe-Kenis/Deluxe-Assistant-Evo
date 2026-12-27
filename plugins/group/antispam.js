// Anti spam chat (port Haimiya MD).
//   .antispam on|off | delete|kick | max <n> | window <detik>
// Lebih dari <max> pesan dalam <window> detik = spam. Mode kick: dikeluarkan setelah 3x peringatan.
import mod from '../../lib/group/moderation.js'

export default {
  platform: 'whatsapp',
  name: 'antispam',
  alias: ['antispamchat'],
  category: 'group',
  group: true,
  desc: 'Anti spam chat (.antispam on|off, delete|kick, max n, window detik)',

  async run({ sock, m, text, reply, isOwner, prefix }) {
    const [a, b] = text.trim().toLowerCase().split(/\s+/)
    const cfg = mod.getFeature(m.chat, 'antispam')
    const status = () => [
      `*ANTISPAM* — ${cfg.on ? '🟢 aktif' : '⚪ nonaktif'}`,
      `• Batas : ${cfg.max} pesan / ${cfg.window} detik`,
      `• Aksi  : ${cfg.action === 'kick' ? 'hapus + kick (3x peringatan)' : 'hapus pesan + peringatan'}`,
      '', `${prefix}antispam on|off`, `${prefix}antispam delete | kick`, `${prefix}antispam max <3-30>`, `${prefix}antispam window <3-60>`
    ].join('\n')
    const n = /^\d+$/.test(b || '') ? +b : null
    const patch = {
      on: { on: true }, off: { on: false }, delete: { action: 'delete' }, hapus: { action: 'delete' }, kick: { action: 'kick' },
      max: n ? { max: Math.min(Math.max(n, 3), 30) } : null, window: n ? { window: Math.min(Math.max(n, 3), 60) } : null
    }[a]
    if (!patch) return reply(status())
    const check = await mod.requireAdmin(sock, m, isOwner)
    if (check.error) return reply(`❌ ${check.error}`)
    const next = mod.setFeature(m.chat, 'antispam', patch)
    let msg = `✅ Antispam ${next.on ? 'aktif' : 'nonaktif'} • ${next.max} pesan/${next.window} detik • aksi ${next.action === 'kick' ? 'kick' : 'hapus pesan'}.`
    if (next.on && !check.botAdmin) msg += '\n\n⚠️ Bot belum jadi admin grup, jadikan admin dulu.'
    return reply(msg)
  }
}
