import limit from '../../lib/limit.js'

export default {
  name: 'limit',
  alias: ['ceklimit', 'ceklimitku'],
  category: 'main',
  desc: 'Cek sisa limit harian',

  async run({ m, reply, isOwner, isPremium }) {
    const s = limit.status([m.sender, ...m.altIds], !!(isOwner || isPremium))
    if (s.unlimited) return reply(`*LIMIT*\nStatus : ${isOwner ? '👑 Owner' : '💎 Premium'}\nLimit : tanpa batas`)
    await reply(`*LIMIT HARIAN*\nTerpakai : ${s.used}\nSisa : ${s.left} / ${s.max}\n\nReset otomatis tiap hari. Premium & owner tanpa batas.`)
  }
}
