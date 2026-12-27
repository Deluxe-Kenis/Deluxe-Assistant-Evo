// #pconly on|off — el bot solo atiende chats privados   |   #gconly on|off — solo grupos
// #chatmode — ver el estado. El owner siempre es atendido en cualquier lugar (se comprueba en handler.js).
import config from '../../lib/config.js'

const ON = /^(on|1|true|aktif|nyala|hidup)$/i
const OFF = /^(off|0|false|mati|nonaktif)$/i
const flag = (v) => (v === true ? '✅ ON' : '❌ OFF')
const INFO = {
  pconly: 'solo atiende *chats privados* (en grupos el bot se queda callado)',
  gconly: 'solo atiende *grupos* (en chats privados el bot se queda callado)'
}

const status = (prefix) =>
  `*▢ MODO DE CHAT*\n\n• PC Only : ${flag(config.get('pconly'))}\n• GC Only : ${flag(config.get('gconly'))}\n\n` +
  `${prefix}pconly on/off\n${prefix}gconly on/off\n_El owner siempre es atendido en cualquier lugar._`

export default {
  platform: 'whatsapp',
  name: 'chatmode',
  alias: ['pconly', 'gconly'],
  category: 'owner',
  owner: true,
  desc: 'Limitar el bot: solo PC / solo grupos (#pconly, #gconly)',

  async run({ command, text, prefix, reply }) {
    if (command === 'chatmode') return reply(status(prefix))
    const other = command === 'pconly' ? 'gconly' : 'pconly'
    const arg = String(text || '').trim().split(/\s+/)[0] || ''
    if (!ON.test(arg) && !OFF.test(arg)) return reply(`${status(prefix)}\n\nUsa: *${prefix}${command} on* o *${prefix}${command} off*`)

    const on = ON.test(arg)
    if ((config.get(command) === true) === on) return reply(`･ﾟ✦ ${command} ya está ${on ? 'activo' : 'inactivo'}.`)

    config.set(command, on)
    let note = ''
    if (on && config.get(other) === true) { config.set(other, false); note = `\n${other} se desactivó automáticamente.` }
    return reply(
      `･ﾟ✦ *${command}* ${on ? 'activado' : 'desactivado'}.` +
      (on ? `\nEl bot ahora ${INFO[command]}.` : '\nEl bot vuelve a atender en cualquier lugar.') + note
    )
  }
}
