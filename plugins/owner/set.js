// #set                -> ver los valores actuales
// #set botName Nombre -> cambiar
// #setbotname Nombre  -> atajo para botName
// #set botName reset  -> volver a settings.js
const KEYS = ['botName', 'ownerName', 'packname', 'author', 'menuBody', 'linkChannel', 'callAllowAll', 'limitHarian', 'rchApiKey', 'rezeMenu', 'rezeMenuDesc', 'lyricsKey', 'izzxdApiKey', 'mediafireEmail', 'mediafirePass']

export default {
  name: 'set',
  alias: ['setbotname', 'setnamabot', 'setnamaowner'],
  category: 'owner',
  owner: true,
  desc: 'Cambiar el nombre del bot y los textos del menú',

  async run({ command, args, text, reply, config, prefix }) {
    let key, value
    if (command === 'setbotname' || command === 'setnamabot') { key = 'botName'; value = text }
    else if (command === 'setnamaowner') { key = 'ownerName'; value = text }
    else { key = KEYS.find((k) => k.toLowerCase() === (args[0] || '').toLowerCase()); value = args.slice(1).join(' ') }

    if (!key) {
      const now = KEYS.map((k) => `• ${k}: ${config.get(k)}`).join('\n')
      return reply(`Configuración actual:\n${now}\n\nEjemplo: ${prefix}set botName Nombre Nuevo`)
    }
    if (!value) return reply(`Escribe el valor. Ejemplo: ${prefix}set ${key} Nombre Nuevo`)
    if (value.toLowerCase() === 'reset') { config.unset(key); return reply(`${key} restablecido a settings.js`) }
    config.set(key, key === 'callAllowAll' ? value.toLowerCase() === 'true' : key === 'limitHarian' ? (parseInt(value, 10) >= 0 ? parseInt(value, 10) : 10) : value)
    await reply(`${key} cambiado a: ${value}`)
  }
}
