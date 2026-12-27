// cr: haimiya md saca — dipindahkan dari Haimiya AI MD (ludorich)
'use strict'
const { loadRemote, sendCard } = require('../../haimiya/lib/richgames')

module.exports = {
  name: 'ludorich',
  command: ['ludorich'],
  category: 'rich',
  desc: 'Ludo lawan bot: dadu, makan bidak, petak aman, jalur rumah',
  run: async ({ sock, from, react, reply }) => {
    react && react('⏳')
    try {
      const html = await loadRemote('ludorich', 'https://raw.githubusercontent.com/YanLynnn/data/refs/heads/main/ludo.html')
      await sendCard(sock, from, html, 'Ludo Live')
      react && react('✅')
    } catch (e) {
      console.log('[ludorich]', e)
      react && react('❌')
      reply('Gagal memuat kartu: ' + (e.message || e))
    }
  }
}
