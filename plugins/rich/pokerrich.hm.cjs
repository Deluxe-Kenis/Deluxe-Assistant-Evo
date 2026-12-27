// cr: haimiya md saca — dipindahkan dari Haimiya AI MD (pokerrich)
'use strict'
const { loadRemote, sendCard } = require('../../haimiya/lib/richgames')

module.exports = {
  name: 'pokerrich',
  command: ['pokerrich'],
  category: 'rich',
  desc: 'Poker Texas Holdem lawan 1-3 bot: blind, raise, all-in, side pot, showdown',
  run: async ({ sock, from, react, reply }) => {
    react && react('⏳')
    try {
      const html = await loadRemote('pokerrich', 'https://raw.githubusercontent.com/YanLynnn/data/refs/heads/main/pokerlive.html')
      await sendCard(sock, from, html, 'Poker Live')
      react && react('✅')
    } catch (e) {
      console.log('[pokerrich]', e)
      react && react('❌')
      reply('Gagal memuat kartu: ' + (e.message || e))
    }
  }
}
