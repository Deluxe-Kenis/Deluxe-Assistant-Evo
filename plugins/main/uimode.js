// #uimode — elige la apariencia del bot (port de Haimiya MD): rich (tarjetas HTML) o text (texto normal)
import uimode from '../../lib/uimode.js'
import config from '../../lib/config.js'

export default {
  platform: 'whatsapp',
  name: 'uimode',
  alias: ['modetampilan', 'tampilanbot'],
  category: 'main',
  desc: 'Ver o cambiar la apariencia del bot: default (menú de Haimiya), rich (tarjetas HTML), button (botones interactivos) o text',
  usage: 'uimode default | rich | button | text',

  async run({ args, reply, prefix, isOwner }) {
    const now = uimode.isDefault() ? 'default' : uimode.get()
    const sub = (args[0] || '').toLowerCase()

    if (!sub) {
      return reply([
        '🎛️ *MODO DE APARIENCIA*',
        `Actual: *${now.toUpperCase()}*`,
        `Tema de tarjeta del menú: *${config.get('menuTheme') || 'reze'}*`,
        '',
        `• ${prefix}uimode default — menú de Haimiya (limpio, tarjeta de cabecera + botones)`,
        `• ${prefix}uimode rich — menú y todas las respuestas como tarjetas HTML`,
        `• ${prefix}uimode button — menú y todas las respuestas como mensajes con botones interactivos`,
        `• ${prefix}uimode text — menú y respuestas en texto normal`,
        `• ${prefix}menutema — cambia el color de la tarjeta (owner)`,
        '',
        `Forzar una vez: ${prefix}menu rich  /  ${prefix}menu text`
      ].join('\n'))
    }

    if (!isOwner) return reply('Solo el owner puede cambiar el modo de apariencia.')
    const m = uimode.set(sub)
    if (!m) return reply(`La opción "${sub}" no es válida. Usa: ${prefix}uimode default | rich | button | text`)
    // #uimode rich debe activar de verdad el menú de tarjetas: quita el interruptor richMenu=false (settings.js / #set richMenu false)
    if (m === 'rich') config.set('richMenu', true)
    return reply(`✅ Apariencia: *${m.toUpperCase()}* — ${m === 'default' ? 'menú de Haimiya (las respuestas a comandos siguen el modo anterior)' : m === 'rich' ? 'menú y respuestas como tarjetas HTML' : m === 'button' ? 'menú y respuestas como mensajes con botones interactivos' : 'respuestas en texto normal'}.\nEscribe ${prefix}menu para ver el resultado. Se aplica al instante, sin reiniciar.`)
  }
}
