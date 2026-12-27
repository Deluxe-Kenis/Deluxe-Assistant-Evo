// Lihat / kirim / hapus log error fitur (logs/error.js).
//   .error            tampilkan (otomatis jadi file kalau panjang)
//   .error file       kirim sebagai file error.js
//   .error clear      hapus log
import fs from 'fs'
import el from '../../lib/errorlog.js'

export default {
  platform: 'whatsapp',
  name: 'errorlog',
  alias: ['error', 'cekerrorlog', 'logerror'],
  category: 'owner',
  owner: true,
  desc: 'Lihat log error fitur untuk disalin ke AI (.error [file | clear])',

  async run({ sock, m, args, reply }) {
    const sub = (args[0] || '').toLowerCase()
    if (sub === 'clear' || sub === 'hapus') return reply(el.clear() ? '✓ Log error dihapus.' : '✗ Gagal menghapus log error.')
    const txt = el.read()
    if (!txt || txt.split('\n/*').length <= 2) return reply('✓ Belum ada error tercatat.')
    if (sub === 'file' || txt.length > 3500) {
      return sock.sendMessage(m.chat, { document: fs.readFileSync(el.FILE), fileName: 'error.js', mimetype: 'text/javascript', caption: `Log error (${(txt.length / 1024).toFixed(1)} KB). Salin lalu tanyakan ke AI.` }, { quoted: m.msg })
    }
    return reply(txt)
  }
}
