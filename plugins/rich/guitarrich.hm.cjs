// cr: haimiya md saca — dipindahkan dari Haimiya AI MD (guitar)
'use strict'
const { loadLocal, sendCard } = require('../../haimiya/lib/richgames')

module.exports = {
  name: 'guitarrich',
  command: ['guitar', 'guitarhero', 'gitar'],
  category: 'rich',
  desc: 'Guitar Hero mini: ketuk not jatuh tepat waktu (kartu rich)',
  run: async ({ sock, from, react, reply }) => {
    react && react('⏳')
    try {
      const html = loadLocal('guitar').replace(/{{BOT}}/g, String(global.botname || 'Haimiya MD') + ' ')
      await sendCard(sock, from, html, 'Guitar Hero')
      react && react('✅')
    } catch (e) {
      console.log('[guitarrich]', e)
      react && react('❌')
      reply('Gagal memuat kartu: ' + (e.message || e))
    }
  }
}
