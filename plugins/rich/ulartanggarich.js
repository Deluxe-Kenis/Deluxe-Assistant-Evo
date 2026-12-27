// cr: rzplus md saca — dipindahkan dari Rzplus AI MD (ulartanggarich)

import _m166 from '../../lib/hm/richgames.js'
const { loadRemote, sendCard } = _m166

export default {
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
