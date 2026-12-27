import limit from '../../lib/limit.js'

export default {
  name: 'limit',
  alias: ['ceklimit', 'ceklimitku'],
  category: 'main',
  desc: 'Ver el límite diario restante',

  async run({ m, reply, isOwner, isPremium }) {
    const s = limit.status([m.sender, ...m.altIds], !!(isOwner || isPremium))
    if (s.unlimited) return reply(`*LÍMITE*\nEstado : ${isOwner ? '👑 Owner' : '💎 Premium'}\nLímite : sin límite`)
    await reply(`*LÍMITE DIARIO*\nUsado : ${s.used}\nRestante : ${s.left} / ${s.max}\n\nSe reinicia automáticamente cada día. Premium y owner sin límite.`)
  }
}
