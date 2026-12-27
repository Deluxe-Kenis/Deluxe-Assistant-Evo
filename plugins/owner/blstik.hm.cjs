// cr: haimiya md saca
// owner/blstik — kelola blacklist Anti Sticker Ranjau (berlaku untuk semua grup yang mengaktifkannya)
//   .blstik (reply stiker) = tambah   .blstik list = daftar   .blstik del <no> = hapus
const R = require('../../haimiya/lib/stickerranjau.js')
const { getMedia, getContextInfo } = require('../../haimiya/lib/utils.js')
const { normalizeMessageContent } = require('@whiskeysockets/baileys')

// Ambil node stiker dari pesan sendiri / pesan yang di-reply (tanpa perlu download)
function stickerInfo(msg) {
  const own = normalizeMessageContent(msg.message)?.stickerMessage
  if (own) return own
  return normalizeMessageContent(getContextInfo(msg)?.quotedMessage)?.stickerMessage || null
}

module.exports = {
  name: 'blstik',
  command: ['blstik', 'blackliststicker', 'blsticker'],
  category: 'owner',
  desc: 'Blacklist stiker untuk Anti Sticker Ranjau',
  usage: '.blstik (reply stiker) | list | del <no>',
  owner: true,
  run: async ({ sock, msg, args, sender, prefix, command, reply }) => {
    const sub = String(args[0] || '').toLowerCase()
    if (sub === 'list') {
      const l = R.read()
      return reply(l.length ? `*BLACKLIST STIKER* (${l.length})\n\n` + l.map((e, i) => `${i + 1}. ${(e.sha256 || '').slice(0, 12)}…${e.visual ? ' (+visual)' : ''}`).join('\n') + `\n\nHapus: ${prefix}${command} del <no>` : 'Blacklist stiker masih kosong.')
    }
    if (sub === 'del' || sub === 'hapus') {
      const n = parseInt(args[1])
      if (!n) return reply(`Format: ${prefix}${command} del <nomor>`)
      return reply(R.removeAt(n - 1) ? `✓ Stiker no. ${n} dihapus dari blacklist.` : `✗ Nomor ${n} tidak ada.`)
    }
    const info = stickerInfo(msg)
    if (!info) return reply(`Reply stiker dengan *${prefix}${command}* untuk memasukkannya ke blacklist.\n\n• ${prefix}${command} list\n• ${prefix}${command} del <no>`)
    // download hanya untuk hash visual; kalau gagal (media kedaluwarsa) tetap didaftarkan lewat fileSha256
    const media = await getMedia(sock, msg, ['stickerMessage']).catch((e) => { console.log('[BLSTIK] download gagal:', e?.message || e); return null })
    const r = await R.add({ buffer: media?.buffer, info }, sender)
    if (r.error) return reply(`✗ Gagal: ${r.error}.`)
    return reply(r.added
      ? `✓ Stiker masuk blacklist (total ${r.total})${media?.buffer ? '' : ' — hanya via hash file (media tidak bisa diunduh)'}. Aktifkan di grup dengan *${prefix}antistikerranjau on*.`
      : '✗ Stiker itu sudah ada di blacklist.')
  }
}
