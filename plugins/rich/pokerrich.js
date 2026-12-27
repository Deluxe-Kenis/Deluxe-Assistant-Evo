// cr: rzplus md saca — dipindahkan dari Rzplus AI MD (pokerrich)

import _m164 from '../../lib/hm/richgames.js'
const { loadRemote, sendCard } = _m164

export default {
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
