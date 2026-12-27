// .del / .delete — hapus pesan yang di-reply.
//  - Pesan bot sendiri: owner bisa hapus di mana saja.
//  - Pesan orang lain: hanya di grup, bot harus admin; pemakai harus owner / admin grup.
import _m147 from '../../lib/util.js'
const { digits } = _m147

export default {
  name: 'del',
  alias: ['delete', 'hapus'],
  category: 'owner',
  platform: 'whatsapp',
  needsInfo: true, // handler mengisi ctx.isAdmin untuk grup
  desc: 'Hapus pesan (reply pesannya)',

  async run({ sock, m, reply, isOwner, isAdmin, isGroup, mess }) {
    if (!isOwner && !(isGroup && isAdmin)) return reply(isGroup ? 'Khusus admin grup / owner.' : mess.owner)
    if (!m.quoted?.id) return reply('Reply pesan yang mau dihapus.')

    const strip = (j) => digits(String(j || '').split('@')[0].split(':')[0])
    const me = [sock.user?.id, sock.user?.lid].filter(Boolean).map(strip)
    const fromMe = me.includes(strip(m.quoted.sender))
    const key = { remoteJid: m.chat, fromMe, id: m.quoted.id }
    if (isGroup && !fromMe) key.participant = m.contextInfo?.participant || m.quoted.sender

    await sock.sendMessage(m.chat, { delete: key })
    // hapus juga perintah .del-nya (hanya berhasil di grup jika bot admin / pesan milik bot)
    if (m.fromMe) await sock.sendMessage(m.chat, { delete: m.key }).catch(() => {})
  }
}
