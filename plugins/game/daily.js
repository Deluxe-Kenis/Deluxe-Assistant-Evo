// .daily — klaim koin harian (1x per hari, zona waktu global.timezone)
import _m104 from '../../lib/games/common.js'
const { wallet, save, fmt } = _m104

const DAILY_COIN = 500
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: global.timezone || 'Asia/Jakarta' }).format(new Date())

export default {
  platform: 'whatsapp',
  name: 'daily',
  alias: ['klaim'],
  category: 'game',
  desc: 'Klaim koin harian',

  async run({ m, reply }) {
    const w = wallet(m.sender, m.pushName)
    if (w.daily === today()) return reply('Kamu sudah klaim hari ini. Coba lagi besok.')
    w.daily = today()
    w.coin += DAILY_COIN
    save()
    await reply(`🎁 Klaim harian berhasil! +${fmt(DAILY_COIN)} koin\n💰 Saldo: *${fmt(w.coin)}*`)
  }
}
