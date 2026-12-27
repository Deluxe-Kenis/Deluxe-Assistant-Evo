// .pconly on|off — bot hanya melayani private chat   |   .gconly on|off — hanya grup
// .chatmode — lihat status. Owner tetap dilayani di mana pun (dicek di handler.js).
import config from '../../lib/config.js'

const ON = /^(on|1|true|aktif|nyala|hidup)$/i
const OFF = /^(off|0|false|mati|nonaktif)$/i
const flag = (v) => (v === true ? '✅ ON' : '❌ OFF')
const INFO = {
  pconly: 'hanya melayani *private chat* (di grup bot diam)',
  gconly: 'hanya melayani *grup* (di private chat bot diam)'
}

const status = (prefix) =>
  `*▢ MODE CHAT*\n\n• PC Only : ${flag(config.get('pconly'))}\n• GC Only : ${flag(config.get('gconly'))}\n\n` +
  `${prefix}pconly on/off\n${prefix}gconly on/off\n_Owner tetap dilayani di mana pun._`

export default {
  platform: 'whatsapp',
  name: 'chatmode',
  alias: ['pconly', 'gconly'],
  category: 'owner',
  owner: true,
  desc: 'Batasi bot: hanya PC / hanya grup (.pconly, .gconly)',

  async run({ command, text, prefix, reply }) {
    if (command === 'chatmode') return reply(status(prefix))
    const other = command === 'pconly' ? 'gconly' : 'pconly'
    const arg = String(text || '').trim().split(/\s+/)[0] || ''
    if (!ON.test(arg) && !OFF.test(arg)) return reply(`${status(prefix)}\n\nGunakan: *${prefix}${command} on* atau *${prefix}${command} off*`)

    const on = ON.test(arg)
    if ((config.get(command) === true) === on) return reply(`･ﾟ✦ ${command} sudah ${on ? 'aktif' : 'nonaktif'}.`)

    config.set(command, on)
    let note = ''
    if (on && config.get(other) === true) { config.set(other, false); note = `\n${other} otomatis dimatikan.` }
    return reply(
      `･ﾟ✦ *${command}* ${on ? 'diaktifkan' : 'dimatikan'}.` +
      (on ? `\nBot sekarang ${INFO[command]}.` : '\nBot kembali melayani semua tempat.') + note
    )
  }
}
