// cr: haimiya md saca
// owner/haimiya-owner — tools owner dari haimiyaai: .setbotpp (ganti foto profil bot) dan .clearchat (bersihkan chat ini)
const { getMedia } = require('../../haimiya/lib/utils.js')

module.exports = {
  name: 'haimiya-owner',
  command: ['setbotpp', 'clearchat'],
  category: 'owner',
  desc: 'Tools owner haimiyaai: setbotpp, clearchat',
  usage: '.setbotpp (reply gambar)',
  owner: true,
  run: async ({ sock, msg, from, command, prefix, reply }) => {
    if (command === 'clearchat') {
      try {
        await sock.chatModify({ delete: true, lastMessages: [{ key: msg.key, messageTimestamp: msg.messageTimestamp }] }, from)
        return
      } catch (e) { return reply(`❌ Gagal membersihkan chat: ${e.message}`) }
    }
    const media = await getMedia(sock, msg, ['imageMessage']).catch(() => null)
    if (!media) return reply(`Kirim/kutip gambar dengan caption ${prefix}setbotpp`)
    if (/webp/i.test(media.info?.mimetype || '')) return reply(`Kirim/kutip gambar (bukan stiker) dengan caption ${prefix}setbotpp`)
    try {
      await sock.updateProfilePicture(sock.user.id.replace(/:\d+@/, '@'), media.buffer)
      return reply('Sukses mengganti pp bot!')
    } catch (e) { return reply('Gagal mengganti pp bot: ' + e.message) }
  }
}
