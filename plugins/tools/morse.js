// cr: rzplus md saca
import fx from '../../lib/hm/textfx.js'
import _m220 from '../../lib/hm/utils.js'
const { getQuotedText } = _m220

export default {
  name: 'morse',
  command: ['morse', 'sandi'],
  category: 'tools',
  desc: 'Teks ⇄ kode morse (otomatis terdeteksi)',
  usage: '<teks | kode morse>',
  run: async ({ msg, text, prefix, reply }) => {
    const input = (text || getQuotedText(msg)).trim()
    if (!input) return reply(`Masukkan teks (atau reply pesan).\nContoh: ${prefix}morse halo dunia`)
    if (input.length > 1500) return reply('Teks terlalu panjang (maks 1500 karakter).')
    return reply(fx.isMorse(input) ? `🔤 ${fx.fromMorse(input)}` : `📡 ${fx.toMorse(input)}`)
  }
}
