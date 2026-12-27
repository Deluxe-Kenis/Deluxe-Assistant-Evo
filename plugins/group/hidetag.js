// Hidetag: kirim pesan yang me-mention semua member tanpa menampilkan daftar tag.
//   .hidetag <teks>   atau reply pesan lalu .hidetag
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
export default {
  platform: 'whatsapp',
  name: 'hidetag',
  alias: ['ht', 'totag', 'pengumuman'],
  category: 'group',
  group: true,
  desc: 'Tag semua member tanpa terlihat (.hidetag <teks> / reply)',

  async run({ sock, m, text, reply, isOwner, prefix }) {
    const mod = require('../../lib/group/moderation')
    const check = await mod.requireAdmin(sock, m, isOwner)
    if (check.error) return reply(`❌ ${check.error}`)
    const mentions = check.meta.participants.map((p) => p.id)
    const body = text.trim() || m.quoted?.text || ''
    if (!body) return reply(`Tulis teks atau reply pesan.\nContoh: ${prefix}hidetag Besok kumpul jam 8`)
    await sock.sendMessage(m.chat, { text: body, mentions })
  }
}
