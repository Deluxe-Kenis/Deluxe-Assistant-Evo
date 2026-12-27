// Prakiraan cuaca (Open-Meteo, tanpa API key). .cuaca bandung | .cuaca kota bogor
import axios from 'axios'

const WMO = { 0: 'Cerah ☀️', 1: 'Cerah berawan 🌤️', 2: 'Berawan ⛅', 3: 'Mendung ☁️', 45: 'Berkabut 🌫️', 48: 'Kabut beku 🌫️', 51: 'Gerimis ringan 🌦️', 53: 'Gerimis 🌦️', 55: 'Gerimis lebat 🌧️', 61: 'Hujan ringan 🌦️', 63: 'Hujan sedang 🌧️', 65: 'Hujan lebat 🌧️', 66: 'Hujan beku 🌧️', 67: 'Hujan beku lebat 🌧️', 71: 'Salju ringan ❄️', 73: 'Salju ❄️', 75: 'Salju lebat ❄️', 80: 'Hujan lokal ringan 🌦️', 81: 'Hujan lokal 🌧️', 82: 'Hujan lokal lebat ⛈️', 95: 'Badai petir ⛈️', 96: 'Badai petir + es ⛈️', 99: 'Badai petir lebat ⛈️' }
const desc = (c) => WMO[c] || `Kode ${c}`

export default {
  name: 'cuaca',
  alias: ['weather', 'prakiraan'],
  category: 'tools',
  desc: 'Cuaca sekarang & prakiraan 3 hari (.cuaca bandung)',
  async run({ text, reply, prefix }) {
    const q = String(text || '').trim()
    if (!q) return reply(`Contoh: ${prefix}cuaca bandung\n${prefix}cuaca kota bogor`)
    try {
      const geo = (await axios.get('https://geocoding-api.open-meteo.com/v1/search', { params: { name: q.replace(/^(kota|kabupaten|kab\.?)\s+/i, ''), count: 1, language: 'id' }, timeout: 12000 })).data?.results?.[0]
      if (!geo) return reply(`Lokasi *${q}* tidak ditemukan. Coba nama kota lain.`)
      const { data: w } = await axios.get('https://api.open-meteo.com/v1/forecast', {
        params: { latitude: geo.latitude, longitude: geo.longitude, timezone: 'auto', forecast_days: 3,
          current: 'temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,precipitation',
          daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' }, timeout: 12000
      })
      const c = w.current, d = w.daily
      const place = [geo.name, geo.admin2, geo.admin1, geo.country].filter((x, i, a) => x && a.indexOf(x) === i).join(', ')
      const days = d.time.map((t, i) => `${new Date(t + 'T00:00:00Z').toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' })}: ${desc(d.weather_code[i])}, ${Math.round(d.temperature_2m_min[i])}–${Math.round(d.temperature_2m_max[i])}°C, hujan ${d.precipitation_probability_max[i] ?? '-'}%`)
      return reply(`🌤️ *CUACA*\n${place}\n\n*Sekarang*\n${desc(c.weather_code)}\nSuhu ${c.temperature_2m}°C (terasa ${c.apparent_temperature}°C)\nLembap ${c.relative_humidity_2m}% | Angin ${c.wind_speed_10m} km/j | Curah ${c.precipitation} mm\n\n*Prakiraan*\n${days.join('\n')}\n\n_Sumber: Open-Meteo_`)
    } catch (e) { return reply(`❌ Gagal mengambil cuaca: ${e.message}`) }
  }
}
