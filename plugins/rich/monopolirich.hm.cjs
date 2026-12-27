// cr: haimiya md saca — dipindahkan dari Haimiya AI MD (monopolirich)
'use strict'
const { loadRemote, sendCard } = require('../../haimiya/lib/richgames')

module.exports = {
  name: 'monopolirich',
  command: ['monopolirich'],
  category: 'rich',
  desc: 'Monopoli lawan bot: 40 petak kota Indonesia, beli, sewa, naikkan level, penjara',
  run: async ({ sock, from, react, reply }) => {
    react && react('⏳')
    try {
      const html = await loadRemote('monopolirich', 'https://raw.githubusercontent.com/YanLynnn/data/refs/heads/main/monopoli.html')
      await sendCard(sock, from, html, 'Monopoli Live')
      react && react('✅')
    } catch (e) {
      console.log('[monopolirich]', e)
      react && react('❌')
      reply('Gagal memuat kartu: ' + (e.message || e))
    }
  }
}
