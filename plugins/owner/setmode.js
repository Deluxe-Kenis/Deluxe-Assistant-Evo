// .setmode button on|off  — tombol interaktif (panel JPM/pushkontak dll). off = teks biasa.
//   .setmode               lihat status
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import config from '../../lib/config.js'

export default {
  name: 'setmode',
  alias: ['setbutton', 'buttonmode'],
  category: 'owner',
  owner: true,
  desc: 'Atur mode tombol interaktif (.setmode button on/off)',
  usage: 'button on|off',

  async run({ args, command, reply, prefix }) {
    const flow = require('../../lib/flowpanel')
    // .setbutton off  /  .setmode button off
    const rest = command === 'setmode' ? args : ['button', ...args]
    const what = String(rest[0] || '').toLowerCase()
    const val = String(rest[1] || '').toLowerCase()
    if (what && what !== 'button' && what !== 'tombol') return reply(`Mode "${what}" tidak dikenal.\nYang tersedia: *button*\nContoh: ${prefix}setmode button off`)
    if (!['on', 'off'].includes(val)) {
      return reply(`*MODE TOMBOL*\nStatus: ${flow.isOn() ? '✓ ON (tombol interaktif)' : '✗ OFF (teks biasa)'}\n\n${prefix}setmode button on\n${prefix}setmode button off`)
    }
    config.set('buttonMode', val === 'on')
    return reply(val === 'on' ? '✓ Mode tombol *ON*. Panel JPM/pushkontak tampil sebagai tombol interaktif.' : '✓ Mode tombol *OFF*. Panel tampil sebagai teks biasa.')
  }
}
