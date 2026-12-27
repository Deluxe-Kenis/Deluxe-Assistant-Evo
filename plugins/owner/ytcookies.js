// Pasang cookies.txt (format Netscape) supaya YouTube/Instagram tidak minta login.
//   kirim file cookies.txt dengan caption .ytcookies (atau reply file itu)   |   .ytcookies status   |   .ytcookies hapus
import fs from 'fs'
import _m159 from '../../lib/ytdlp.js'
const { paths } = _m159

export default {
  platform: 'whatsapp',
  name: 'ytcookies',
  alias: ['setcookies'],
  category: 'owner',
  owner: true,
  desc: 'Pasang cookies.txt untuk yt-dlp (kirim/reply file) | status | hapus',

  async run({ m, args, prefix, reply }) {
    const sub = (args[0] || '').toLowerCase()
    if (sub === 'hapus') { fs.rmSync(paths.COOKIES_FILE, { force: true }); return reply('◈ Cookies dihapus.') }
    if (sub === 'status') {
      if (!fs.existsSync(paths.COOKIES_FILE)) return reply('Belum ada cookies terpasang.')
      const st = fs.statSync(paths.COOKIES_FILE)
      return reply(`✓ Cookies terpasang (${(st.size / 1024).toFixed(1)} KB, diubah ${new Date(st.mtime).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB).`)
    }

    const src = m.type === 'documentMessage' ? m : m.quoted?.type === 'documentMessage' ? m.quoted : null
    const buffer = src ? await src.download().catch(() => null) : null
    if (!buffer) {
      return reply(
        `Kirim file *cookies.txt* (format Netscape) dengan caption ${prefix}ytcookies, atau reply file itu dengan ${prefix}ytcookies.\n\n` +
        'Cara membuat: login YouTube di browser (disarankan akun cadangan), ekspor cookies dengan ekstensi "Get cookies.txt LOCALLY".\n' +
        '△ Jangan pakai akun utama. Cookies bisa kedaluwarsa lebih cepat jika dipakai dari IP server.'
      )
    }
    const text = buffer.toString('utf8')
    const valid = /youtube\.com|google\.com|instagram\.com/.test(text) && text.split('\n').some((l) => l.split('\t').length >= 7)
    if (!valid || text.length > 2_000_000) return reply('File bukan cookies.txt format Netscape yang valid (harus berisi baris bertab untuk youtube.com / instagram.com).')

    fs.mkdirSync(paths.BIN_DIR, { recursive: true })
    fs.writeFileSync(paths.COOKIES_FILE, text.startsWith('# Netscape') ? text : `# Netscape HTTP Cookie File\n${text}`, { mode: 0o600 })
    const n = text.split('\n').filter((l) => l && !l.startsWith('#') && l.split('\t').length >= 7).length
    await reply(`✓ Cookies terpasang (${n} entri).\nPesan berisi file cookies sebaiknya dihapus dari chat.`)
  }
}
