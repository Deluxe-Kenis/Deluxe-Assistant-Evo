/*
 * name    : DelSwgc
 * creator : yans (versi zapo-js), disesuaikan ke Baileys
 * source  : https://whatsapp.com/channel/0029Vb9w8nY0QeacvmqJ0U0w
 * Pakai   : reply status grup lalu ketik .delswgc
 * Akses   : owner dan admin grup; bot harus admin
 */
const num = (jid) => String(jid || '').split('@')[0].split(':')[0]

export default {
  platform: 'whatsapp',
  name: 'delswgc',
  category: 'group',
  group: true,
  needsInfo: true, // supaya handler mengisi isAdmin
  desc: 'Hapus status grup: reply statusnya lalu delswgc',

  async run({ sock, m, reply, isOwner, isAdmin, prefix }) {
    if (!isOwner && !isAdmin) return reply('Khusus owner dan admin grup.')
    const info = m.contextInfo
    if (!info?.stanzaId || !info.participant) return reply(`Reply status grupnya, lalu ketik ${prefix}delswgc`)
    const fromMe = [sock.user?.id, sock.user?.lid].filter(Boolean).map(num).includes(num(info.participant))
    try {
      await sock.sendMessage(m.chat, { delete: { remoteJid: m.chat, id: info.stanzaId, fromMe, participant: info.participant } })
    } catch (e) {
      await reply(`Gagal hapus: ${e.message}\nCek apakah bot sudah jadi admin.`)
    }
  }
}
