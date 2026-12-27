// Hari libur nasional & cuti bersama (port Haimiya MD). .harilibur | .harilibur 10 | .harilibur 2026
import axios from 'axios'

const SOURCES = [
  (y) => `https://api-harilibur.vercel.app/api?year=${y}`,
  (y) => `https://dayoffapi.vercel.app/api?year=${y}`,
  (y) => `https://date.nager.at/api/v3/PublicHolidays/${y}/ID`
]
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']
const pad = (n) => String(n).padStart(2, '0')
const cache = new Map()

function normalize(json) {
  const list = Array.isArray(json) ? json : Array.isArray(json?.data) ? json.data : []
  const out = []
  for (const x of list) {
    const mt = String(x?.holiday_date ?? x?.tanggal ?? x?.date ?? '').trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
    const name = String(x?.holiday_name ?? x?.keterangan ?? x?.localName ?? x?.name ?? '').trim()
    if (!mt || !name) continue
    out.push({ date: `${mt[1]}-${pad(mt[2])}-${pad(mt[3])}`, name, cuti: x?.is_cuti === true || /cuti/i.test(name) || x?.is_national_holiday === false })
  }
  return out
}
async function holidaysOf(year) {
  const c = cache.get(year)
  if (c && Date.now() - c.t < 864e5) return c.list
  for (const src of SOURCES) {
    try {
      const { data } = await axios.get(src(year), { timeout: 12000 })
      const seen = new Set()
      const list = normalize(data).sort((a, b) => a.date.localeCompare(b.date)).filter((h) => { const k = h.date + h.name; if (seen.has(k)) return false; seen.add(k); return true })
      if (list.length) { cache.set(year, { t: Date.now(), list }); return list }
    } catch {}
  }
  return []
}
function today() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: global.timezone || 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()).map((x) => [x.type, x.value]))
  return { y: +p.year, m: +p.month, d: +p.day, str: `${p.year}-${p.month}-${p.day}` }
}
const label = (h) => { const [y, m, d] = h.date.split('-').map(Number); return `${HARI[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}, ${d} ${BULAN[m - 1].slice(0, 3)} ${y}` }
const line = (h) => `${label(h)}\n   ${h.name}${h.cuti && !/cuti/i.test(h.name) ? ' (cuti bersama)' : ''}`
const FOOT = '\n\n_Sumber: data hari libur nasional & cuti bersama_'

export default {
  name: 'harilibur',
  alias: ['libur', 'tanggalmerah'],
  category: 'tools',
  desc: 'Hari libur nasional (.harilibur, .harilibur 10, .harilibur 2026)',
  async run({ text, reply }) {
    const arg = String(text || '').trim(), t = today()
    try {
      if (/^\d{4}$/.test(arg)) {
        const y = Number(arg)
        if (y < 2015 || y > t.y + 2) return reply('Tahun di luar jangkauan data.')
        const list = await holidaysOf(y)
        if (!list.length) return reply(`Data hari libur ${y} belum tersedia.`)
        return reply(`📅 *HARI LIBUR ${y}* (${list.length})\n\n${list.map(line).join('\n')}${FOOT}`)
      }
      if (/^\d{1,2}$/.test(arg)) {
        const mo = Number(arg)
        if (mo < 1 || mo > 12) return reply('Bulan harus 1-12.')
        const all = await holidaysOf(t.y)
        if (!all.length) return reply(`Data hari libur ${t.y} belum tersedia.`)
        const list = all.filter((h) => Number(h.date.slice(5, 7)) === mo)
        if (!list.length) return reply(`Tidak ada hari libur nasional di ${BULAN[mo - 1]} ${t.y}.`)
        return reply(`📅 *HARI LIBUR ${BULAN[mo - 1].toUpperCase()} ${t.y}*\n\n${list.map(line).join('\n')}${FOOT}`)
      }
      if (arg) return reply('Format tidak dikenal.\n\n• harilibur (terdekat)\n• harilibur 10 (per bulan)\n• harilibur 2026 (per tahun)')
      const cur = await holidaysOf(t.y)
      if (!cur.length) return reply(`Data hari libur ${t.y} belum tersedia.`)
      const all = [...cur, ...(await holidaysOf(t.y + 1).catch(() => []))]
      const now = all.filter((h) => h.date === t.str), next = all.filter((h) => h.date > t.str).slice(0, 5)
      return reply(`📅 *HARI LIBUR TERDEKAT*\n\n${now.length ? `Hari ini *libur*: ${now.map((h) => h.name).join(', ')} 🎉` : 'Hari ini bukan hari libur nasional.'}${next.length ? `\n\n*Selanjutnya*\n${next.map(line).join('\n')}` : ''}${FOOT}`)
    } catch (e) { return reply(`❌ Gagal mengambil data: ${e.message}`) }
  }
}
