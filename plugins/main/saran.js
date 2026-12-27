// Saran / request / feedback ke owner (port Haimiya MD).
//   .saran <teks>   (alias: .request .feedback .usul)   -> kirim ke owner, dapat nomor #id
//   .saranku        (alias: .cekrequest .statussaran)   -> lihat status saran milikmu
// Owner membalas lewat .setsaran / .listsaran (plugins/owner/setsaran.js).
import sr from '../../lib/saran.js'

const CEK = new Set(['saranku', 'statussaran', 'cekrequest'])

export default {
  name: 'saran',
  alias: ['request', 'feedback', 'usul', 'saranku', 'statussaran', 'cekrequest'],
  category: 'main',
  desc: 'Kirim saran/request/feedback ke owner & cek statusnya (.saranku)',

  async run({ sock, m, command, text, prefix, reply }) {
    const ids = [m.sender, ...(m.altIds || [])]

    if (CEK.has(command)) {
      const list = sr.milik(ids)
      if (!list.length) return reply('Kamu belum pernah mengirim saran.')
      const baris = list.map((x) => `*#${x.id}* ${sr.STATUS[x.status]}\n${x.teks.slice(0, 120)}${x.teks.length > 120 ? '…' : ''}${x.catatan ? `\n💬 Owner: ${x.catatan}` : ''}`)
      return reply(`📋 *SARANMU*\n\n${baris.join('\n\n')}`)
    }

    if (!text) return reply(`Contoh: ${prefix}${command} tambahkan fitur cek zodiak harian\n\nCek status saranmu: ${prefix}saranku`)
    const r = sr.kirim(ids, m.sender, m.pushName, text)
    if (!r.ok) return reply(`⚠️ ${r.msg}`)
    await sr.notifOwner(sock, r.item, prefix).catch(() => null)
    return reply(`✅ Saran terkirim dengan nomor *#${r.item.id}*.\nCek statusnya kapan saja dengan *${prefix}saranku*.`)
  }
}
