// cr: haimiya md saca — dipindahkan dari Haimiya AI MD (ulartanggarich)
'use strict'
const { loadRemote, sendCard } = require('../../haimiya/lib/richgames')

module.exports = {
  name: 'ulartanggarich',
  command: ['ulartanggarich'],
  category: 'rich',
  desc: 'Ular Tangga lawan 1-3 bot: dadu animasi, ular dan tangga, dadu 6 jalan lagi',
  run: async ({ sock, from, react, reply }) => {
    react && react('⏳')
    try {
      const html = await loadRemote('ulartanggarich', 'https://raw.githubusercontent.com/YanLynnn/data/refs/heads/main/ulartanggalive.html')
      await sendCard(sock, from, html, 'Ular Tangga Live')
      react && react('✅')
    } catch (e) {
      console.log('[ulartanggarich]', e)
      react && react('❌')
      reply('Gagal memuat kartu: ' + (e.message || e))
    }
  }
}
