// Owner: kelola saran masuk.
//   .listsaran [menunggu|diproses|selesai|ditolak]
//   .setsaran <id> <diproses|selesai|ditolak|hapus> [catatan]   -> user otomatis diberi tahu
//   .setsaran on|off                                            -> hidup/matikan fitur saran
import sr from '../../lib/saran.js'

export default {
  platform: 'whatsapp',
  name: 'setsaran',
  alias: ['listsaran'],
  category: 'owner',
  owner: true,
  desc: 'Kelola saran masuk (.listsaran, .setsaran <id> <status> [catatan], .setsaran on|off)',

  async run({ sock, command, text, prefix, reply }) {
    if (command === 'listsaran') {
      const status = String(text || '').trim().toLowerCase()
      if (status && !sr.STATUS[status]) return reply(`Status harus salah satu: ${Object.keys(sr.STATUS).join(', ')}`)
      const list = sr.daftar(status || null)
      if (!list.length) return reply('Tidak ada saran.')
      const baris = list.map((x) => `*#${x.id}* ${sr.STATUS[x.status]} • ${x.nama} (${x.nums[0] || '-'})\n${x.teks.slice(0, 160)}${x.teks.length > 160 ? '…' : ''}`)
      return reply(`📩 *DAFTAR SARAN* (${list.length})\n\n${baris.join('\n\n')}`)
    }

    const [id, status, ...rest] = String(text || '').trim().split(/\s+/)
    if (/^(on|off)$/i.test(id || '')) {
      sr.setCfg({ on: id.toLowerCase() === 'on' })
      return reply(`✅ Fitur saran sekarang *${id.toLowerCase() === 'on' ? 'AKTIF' : 'MATI'}*.`)
    }
    if (!id || !status) return reply(`Contoh: ${prefix}setsaran 3 diproses sedang dikerjakan\nStatus: ${Object.keys(sr.STATUS).join(', ')}, hapus\n\nFitur saran: ${sr.cfg().on ? 'AKTIF' : 'MATI'} (${prefix}setsaran on|off)`)
    const r = sr.set(id, status.toLowerCase(), rest.join(' '))
    if (!r.ok) return reply(`⚠️ ${r.msg}`)
    if (r.hapus) return reply(`🗑️ Saran #${id} dihapus.`)
    await sock.sendMessage(r.item.jid, {
      text: `📢 *UPDATE SARANMU #${r.item.id}*\n\nStatus: ${sr.STATUS[r.item.status]}${r.item.catatan ? `\n💬 Catatan owner: ${r.item.catatan}` : ''}\n\n"${r.item.teks.slice(0, 200)}"`
    }).catch(() => null)
    return reply(`✅ Saran #${r.item.id} → ${sr.STATUS[r.item.status]}. User sudah diberi tahu.`)
  }
}
