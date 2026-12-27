// #setmode button on|off  — botones interactivos (panel JPM/pushkontak, etc.). off = texto normal.
//   #setmode               ver el estado
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import config from '../../lib/config.js'

export default {
  name: 'setmode',
  alias: ['setbutton', 'buttonmode'],
  category: 'owner',
  owner: true,
  desc: 'Configurar el modo de botones interactivos (#setmode button on/off)',
  usage: 'button on|off',

  async run({ args, command, reply, prefix }) {
    const flow = require('../../lib/flowpanel')
    // #setbutton off  /  #setmode button off
    const rest = command === 'setmode' ? args : ['button', ...args]
    const what = String(rest[0] || '').toLowerCase()
    const val = String(rest[1] || '').toLowerCase()
    if (what && what !== 'button' && what !== 'tombol') return reply(`Modo "${what}" no reconocido.\nDisponible: *button*\nEjemplo: ${prefix}setmode button off`)
    if (!['on', 'off'].includes(val)) {
      return reply(`*MODO DE BOTONES*\nEstado: ${flow.isOn() ? '✓ ON (botones interactivos)' : '✗ OFF (texto normal)'}\n\n${prefix}setmode button on\n${prefix}setmode button off`)
    }
    config.set('buttonMode', val === 'on')
    return reply(val === 'on' ? '✓ Modo de botones *ON*. Los paneles JPM/pushkontak se muestran como botones interactivos.' : '✓ Modo de botones *OFF*. Los paneles se muestran como texto normal.')
  }
}
