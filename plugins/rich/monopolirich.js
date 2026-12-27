// Monopoli lawan bot. Papan disimpan di bot (lib/hm/richgames/monopoli.html), tidak diambil dari internet.
import _m163 from '../../lib/hm/richgames.js'
const { loadLocal, sendCard } = _m163

export default {
  name: 'monopolirich',
  command: ['monopolirich'],
  category: 'rich',
  desc: 'Monopoli lawan bot: 40 petak kota Indonesia, beli, sewa, naikkan level, penjara',
  run: async ({ sock, from, react, reply }) => {
    react && react('⏳')
    try {
      await sendCard(sock, from, loadLocal('monopoli'), 'Monopoli Live')
      react && react('✅')
    } catch (e) {
      console.log('[monopolirich]', e)
      react && react('❌')
      reply('Gagal mengirim kartu: ' + (e.message || e))
    }
  }
}
