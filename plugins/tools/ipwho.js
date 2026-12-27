// Lookup info IP publik (port Haimiya MD). .ipwho 8.8.8.8
import axios from 'axios'

export default {
  name: 'ipwho',
  alias: ['ipinfo'],
  category: 'tools',
  desc: 'Info lokasi & ISP dari alamat IP publik (.ipwho 8.8.8.8)',
  async run({ args, text, reply, prefix }) {
    const ip = (args[0] || '').trim()
    if (!ip) return reply(`Masukkan alamat IP.\nContoh: ${prefix}ipwho 8.8.8.8`)
    if (!/^[\w.:\-]+$/.test(ip)) return reply('❌ Format IP/domain tidak valid.')
    try {
      const { data: d } = await axios.get(`http://ip-api.com/json/${encodeURIComponent(ip)}`, {
        params: { fields: 'status,message,country,countryCode,region,regionName,city,zip,lat,lon,timezone,isp,org,as,query' }, timeout: 10000
      })
      if (d.status !== 'success') return reply(`❌ Gagal lookup *${ip}*: ${d.message || 'IP tidak valid'}`)
      return reply(`🌐 *IP INFORMATION*\n\nIP       : ${d.query}\nNegara   : ${d.country} (${d.countryCode})\nWilayah  : ${d.regionName} (${d.region})\nKota     : ${d.city} (${d.zip || '-'})\nISP      : ${d.isp}\nOrg      : ${d.org || '-'}\nASN      : ${d.as || '-'}\nTimezone : ${d.timezone}\nKoordinat: ${d.lat}, ${d.lon}`)
    } catch (e) { return reply(`❌ Error lookup IP: ${e.message}`) }
  }
}
