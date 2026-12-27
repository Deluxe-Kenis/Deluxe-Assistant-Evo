// cr: Haimiya MD
// .antilinkgc | .antilinkch | .antilinkall  (on|off|delete|kick) — enforce di lib/group/guard.js
import guard from '../../lib/group/guard.js'

const INFO = { antilinkgc: 'link grup WhatsApp', antilinkch: 'link saluran WhatsApp', antilinkall: 'semua link' }
const MAP = { on: { on: true }, off: { on: false }, delete: { action: 'delete' }, hapus: { action: 'delete' }, kick: { action: 'kick' } }

export default {
  platform: 'whatsapp',
  name: 'antilink',
  command: ['antilink', ...Object.keys(INFO)],
  multi: true,
  category: 'group',
  group: true,
  desc: 'Anti link (grup, saluran, semua)',
  descs: {
    antilink: 'Status semua antilink',
    ...Object.fromEntries(Object.entries(INFO).map(([k, v]) => [k, `Anti ${v} (on|off|delete|kick)`]))
  },

  async run({ sock, m, command, text, reply, isOwner, prefix }) {
    const arg = text.trim().toLowerCase()
    if (!MAP[arg]) {
      const rows = Object.entries(INFO).map(([k, v]) => {
        const c = guard.get(m.chat, k)
        return `${c.on ? '🟢' : '⚪'} ${prefix}${k} — ${v} (${c.action === 'kick' ? 'hapus + kick' : 'hapus'})`
      })
      return reply(`*ANTILINK*\n\n${rows.join('\n')}\n\nPakai: ${prefix}antilinkgc on | off | delete | kick\nAdmin grup & owner tidak terkena. Bot harus admin.`)
    }
    const check = await guard.requireAdmin(sock, m, isOwner)
    if (check.error) return reply(`❌ ${check.error}`)
    const feature = command === 'antilink' ? 'antilinkgc' : command
    const next = guard.set(m.chat, feature, MAP[arg])
    let msg = `✅ ${feature} ${next.on ? 'aktif' : 'nonaktif'} • aksi ${next.action === 'kick' ? 'hapus + kick' : 'hapus pesan'}.`
    if (next.on && !check.botAdmin) msg += '\n\n⚠️ Jadikan bot admin dulu supaya bisa menghapus pesan.'
    return reply(msg)
  }
}
