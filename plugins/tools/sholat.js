// cr: Haimiya MD — .sholat <kota> : jadwal sholat hari ini (Aladhan, metode Kemenag RI)
const TZ = 'Asia/Jakarta'
const ROWS = [['Imsak', 'Imsak'], ['Subuh', 'Fajr'], ['Terbit', 'Sunrise'], ['Dzuhur', 'Dhuhr'], ['Ashar', 'Asr'], ['Maghrib', 'Maghrib'], ['Isya', 'Isha']]

export default {
  platform: 'whatsapp',
  name: 'sholat',
  alias: ['jadwalsholat', 'salat', 'shalat'],
  category: 'tools',
  desc: 'Jadwal sholat hari ini (.sholat <kota>)',

  async run({ args, reply, prefix, command }) {
    const city = args.join(' ').trim()
    if (!city) return reply(`Contoh: ${prefix}${command} Jakarta`)
    try {
      const url = `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(city)}&country=Indonesia&method=20`
      const r = await fetch(url, { signal: AbortSignal.timeout(20000) })
      const j = await r.json()
      const t = j?.data?.timings
      if (!r.ok || !t) return reply(`❌ Kota *${city}* tidak ditemukan. Coba nama kota/kabupaten lain.`)
      const d = j.data.date
      const lines = ROWS.map(([label, k]) => `• ${label.padEnd(8)}: ${String(t[k]).slice(0, 5)}`)
      return reply(`🕌 *Jadwal Sholat ${city.replace(/\b\w/g, (c) => c.toUpperCase())}*\n📅 ${d?.readable || ''} · ${d?.hijri?.day || ''} ${d?.hijri?.month?.en || ''} ${d?.hijri?.year || ''} H\n\n${lines.join('\n')}\n\n_Metode Kemenag RI · waktu setempat kota_`)
    } catch (e) {
      console.error('[sholat]', e.message)
      return reply('❌ Gagal ambil jadwal sholat, coba lagi nanti.')
    }
  }
}
