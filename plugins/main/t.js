// .t — jumlah total command bot (versi singkat dari .totalfitur). Porting dari Haimiya AI V16 (main/t).
import loader from '../../lib/loader.js'
import config from '../../lib/config.js'

export default {
  name: 't',
  category: 'main',
  desc: 'Jumlah total command bot (singkat)',

  async run({ reply, isOwner }) {
    const list = loader.getEntries().filter((e) => !e.hidden && (!e.platform || [].concat(e.platform).includes('whatsapp')) && (isOwner || !e.owner))
    const nama = String(config.get('botName') || 'BOT').toUpperCase()
    return reply(`📊 *TOTAL COMMAND ${nama}*\n\nTotal command : *${list.length.toLocaleString('id-ID')}*`)
  }
}
