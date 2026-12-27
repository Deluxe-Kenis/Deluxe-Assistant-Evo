// Daftarkan akunmu sebagai owner pakai kode dari konsol bot (hanya chat pribadi).
//   .claimowner <kode>      alias: .jadiowner
import claim from '../../lib/claimowner.js'

export default {
  platform: 'whatsapp',
  name: 'claimowner',
  alias: ['jadiowner'],
  category: 'owner',
  private: true,
  desc: 'Daftarkan akunmu sebagai owner dengan kode dari konsol bot (chat pribadi)',

  async run({ m, args, isOwner, prefix, reply }) {
    if (isOwner) return reply('Kamu sudah terdaftar sebagai owner. ✓')
    if (!args[0]) return reply(`Lihat kode di konsol/terminal bot (tercetak saat bot tersambung), lalu kirim:\n${prefix}claimowner <kode>`)
    const r = claim.tryClaim([m.sender, ...m.altIds], args[0])
    if (r.error) return reply(`✗ ${r.error}`)
    await reply(`✓ Akun ini sekarang terdaftar sebagai *owner* (ID ${r.id}).\nHapus pesan berisi kode tadi.`)
  }
}
