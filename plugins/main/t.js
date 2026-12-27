// #t — cantidad total de comandos del bot (versión corta de #totalfitur). Portado de Haimiya AI V16 (main/t).
import loader from '../../lib/loader.js'
import config from '../../lib/config.js'

export default {
  name: 't',
  category: 'main',
  desc: 'Cantidad total de comandos del bot (resumen)',

  async run({ reply, isOwner }) {
    const list = loader.getEntries().filter((e) => !e.hidden && (!e.platform || [].concat(e.platform).includes('whatsapp')) && (isOwner || !e.owner))
    const nama = String(config.get('botName') || 'BOT').toUpperCase()
    return reply(`📊 *TOTAL DE COMANDOS ${nama}*\n\nTotal de comandos : *${list.length.toLocaleString('es-ES')}*`)
  }
}
