// #botmode <categoría> — salvo el owner, solo se pueden usar comandos de esa categoría.
// #botmode all        — vuelve a la normalidad. Se comprueba en handler.js mediante allowed(command).
import config from '../../lib/config.js'
import loader from '../../lib/loader.js'

const current = () => String(config.get('botMode') || 'all').toLowerCase()
const categories = () => [...new Set(loader.getEntries().map((e) => e.category))].filter(Boolean).sort()

export default {
  platform: 'whatsapp',
  name: 'botmode',
  category: 'owner',
  owner: true,
  desc: 'Limitar el bot a una sola categoría (#botmode <categoría> / all)',

  // true = el comando puede usarlo un no-owner en el modo actual
  allowed(command) {
    const mode = current()
    if (mode === 'all') return true
    const c = String(command).toLowerCase()
    const e = loader.getEntries().find((x) => x.cmd === c || (x.alias || []).includes(c))
    return !!e && e.category === mode
  },

  async run({ text, prefix, command, reply }) {
    const arg = String(text || '').trim().toLowerCase()
    const now = current()
    const cats = categories()
    if (!arg) {
      return reply(
        `･ﾟ✦ *MODO DEL BOT*\n\nModo actual: *${now}*\n` +
        (now !== 'all' ? `Salvo el owner, solo se pueden usar comandos de la categoría *${now}*.\n\n` : 'Todas las categorías activas para todos.\n\n') +
        `${prefix}${command} <categoría>  — activar el modo de solo esa categoría\n${prefix}${command} all  — desactivar el modo, volver a normal\n\n*Categorías disponibles:*\n${cats.map((c) => `• ${c}`).join('\n')}`
      )
    }
    if (['all', 'off', 'normal'].includes(arg)) { config.set('botMode', 'all'); return reply('･ﾟ✦ Modo del bot restablecido a *all* (todas las categorías activas para todos).') }
    if (!cats.includes(arg)) return reply(`Categoría *${arg}* no encontrada.\n\nCategorías disponibles:\n${cats.map((c) => `• ${c}`).join('\n')}`)
    config.set('botMode', arg)
    return reply(`･ﾟ✦ Modo del bot cambiado a *${arg}*.\n\nSalvo el owner, ahora solo se pueden usar comandos de la categoría *${arg}*.\nEscribe ${prefix}${command} all para volver a la normalidad.`)
  }
}
