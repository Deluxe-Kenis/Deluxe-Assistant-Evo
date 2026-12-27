// cr: Haimiya MD (fitur dari Furina MD)
/*
 * Plugin : gachanokos — gacha nomor kosong (nokos) + cek OTP masuk.
 * Pakai  : .gachanokos / .gachanomor     -> dapat 1 nomor acak
 *          .listotp [jumlah]             -> OTP terbaru (default 10, maks 30) | alias .cekotp .getotp
 * Syarat : premium / owner. Sumber data: API publik ddxotp (bisa mati sewaktu-waktu).
 */
import axios from 'axios'

const BASE = 'https://weak-deloris-nothing672434-fe85179d.koyeb.app/api'
const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36',
  Referer: 'https://www.ddxotp.xyz/',
  Accept: 'application/json'
}
const get = (path) => axios.get(BASE + path, { headers: HEADERS, timeout: 20000, responseType: 'json' }).then((r) => r.data)
const react = (sock, m, text) => sock.sendMessage(m.chat, { react: { text, key: m.key } }).catch(() => null)

export default {
  platform: 'whatsapp',
  name: 'gachanokos',
  alias: ['gachanomor', 'listotp', 'cekotp', 'getotp'],
  category: 'tools',
  premium: true,
  desc: 'Gacha nomor kosong (.gachanokos) & cek OTP masuk (.listotp [jumlah])',

  async run({ sock, m, text, reply, command, prefix, isPremium }) {
    if (!isPremium) return reply('⭐ Fitur ini khusus premium.')

    if (/^(listotp|cekotp|getotp)$/.test(command)) {
      let limit = text ? parseInt(text) : 10
      if (isNaN(limit) || limit < 1) limit = 10
      if (limit > 30) return reply('⚠️ Maksimal 30 OTP sekali cek supaya tidak spam.')
      await react(sock, m, '⏳')
      try {
        const data = await get(`/otps?limit=${limit}`)
        if (!data?.success || !data.otps?.length) return reply('❌ Belum ada OTP terbaru yang masuk.')
        let out = `✅ *${data.otps.length} OTP terbaru*\n📊 _Total di server: ${data.total}_\n`
        data.otps.forEach((o, i) => {
          out += `\n*${i + 1}. ${o.sender}*\n⏰ ${o.time}\n🏳️ ${o.flag} ${o.country}\n📞 +${o.number}\n🔑 ${o.otp ? `*${o.otp}*` : '_(link / tidak terdeteksi)_'}\n💬 ${String(o.message || '').replace(/\\n/g, ' ')}\n─────────────`
        })
        await react(sock, m, '✅')
        return reply(out.trim())
      } catch (e) {
        console.error('[listotp]', e.message)
        return reply('❌ Gagal cek OTP, server sumber sedang bermasalah.')
      }
    }

    await react(sock, m, '🎰')
    try {
      const data = await get('/numbers')
      const list = data?.numbers
      if (!Array.isArray(list) || !list.length) return reply('😒 Stok nomor sedang kosong, coba lagi nanti.')
      const n = list[Math.floor(Math.random() * list.length)]
      await react(sock, m, '💖')
      return reply(`🎰 *GACHA NOKOS BERHASIL!*\n\n🆔 *ID:* ${n.id}\n🏳️ *Negara:* ${n.flag} ${n.country} (+${n.countryCode})\n📞 *Nomor:* ${n.number}\n\nCek OTP-nya: ${prefix}listotp`)
    } catch (e) {
      console.error('[gachanokos]', e.message)
      return reply('❌ Gagal ambil nomor, server sumber sedang bermasalah.')
    }
  }
}
