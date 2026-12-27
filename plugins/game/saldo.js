// .saldo — cek koin game (dipakai ludo, monopoli, blackjack)
import _m114 from '../../lib/games/common.js'
const { wallet, save, fmt } = _m114

export default {
  platform: 'whatsapp',
  name: 'saldo',
  alias: ['koin', 'dompet'],
  category: 'game',
  desc: 'Cek saldo koin game',

  async run({ m, reply, prefix }) {
    const w = wallet(m.sender, m.pushName)
    save()
    await reply(`💰 Saldo koin kamu: *${fmt(w.coin)}*\nKlaim koin harian: ${prefix}daily`)
  }
}
