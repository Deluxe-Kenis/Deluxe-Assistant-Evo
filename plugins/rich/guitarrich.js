// cr: rzplus md saca — dipindahkan dari Rzplus AI MD (guitar)

import _m161 from '../../lib/hm/richgames.js'
const { loadLocal, sendCard } = _m161

export default {
  name: 'guitarrich',
  command: ['guitar', 'guitarhero', 'gitar'],
  category: 'rich',
  desc: 'Guitar Hero mini: ketuk not jatuh tepat waktu (kartu rich)',
  run: async ({ sock, from, react, reply }) => {
    react && react('⏳')
    try {
      const html = loadLocal('guitar').replace(/{{BOT}}/g, String(global.botname || global.botName || 'Haimiya MD') + ' ')
      await sendCard(sock, from, html, 'Guitar Hero')
      react && react('✅')
    } catch (e) {
      console.log('[guitarrich]', e)
      react && react('❌')
      reply('Gagal memuat kartu: ' + (e.message || e))
    }
  }
}
