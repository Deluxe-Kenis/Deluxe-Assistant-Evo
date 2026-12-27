// .8ball, .rate, .npmstalk
import _m101 from 'crypto'
const { randomInt } = _m101

const BALL = ['Iya, pasti.', 'Kemungkinan besar iya.', 'Bisa jadi.', 'Coba tanya lagi nanti.', 'Belum jelas.', 'Kayaknya nggak.', 'Jangan berharap.', 'Nggak.']

export default [
  {
    name: '8ball',
    command: ['8ball', 'bolaajaib'],
    category: 'game',
    desc: 'Bola ajaib (.8ball <pertanyaan>)',
    run: async ({ text, prefix, reply }) => text.trim()
      ? reply(`🎱 *Bola Ajaib*\n\n❓ ${text}\n➤ ${BALL[randomInt(BALL.length)]}`)
      : reply(`Contoh: ${prefix}8ball apakah aku bakal menang?`)
  },
  {
    name: 'rate',
    command: ['rate', 'nilai'],
    category: 'game',
    desc: 'Nilai acak 0-100 (.rate <hal>)',
    run: async ({ text, prefix, reply }) => text.trim()
      ? reply(`📊 *Rate*\n\n➤ ${text}\n➤ Nilai: *${randomInt(101)}%*`)
      : reply(`Contoh: ${prefix}rate masakan aku`)
  },
  {
    name: 'npmstalk',
    command: ['npmstalk', 'npminfo'],
    category: 'tools',
    desc: 'Info paket npm (.npmstalk <nama>)',
    run: async ({ text, prefix, reply }) => {
      const name = text.trim().toLowerCase()
      if (!/^(@[a-z0-9~-][a-z0-9._~-]*\/)?[a-z0-9~-][a-z0-9._~-]*$/.test(name)) return reply(`Contoh: ${prefix}npmstalk sharp`)
      const r = await fetch(`https://registry.npmjs.org/${name.replace('/', '%2F')}`, { signal: AbortSignal.timeout(20000) })
      if (r.status === 404) return reply('Paket tidak ditemukan.')
      if (!r.ok) return reply(`Registry npm error (HTTP ${r.status}).`)
      const d = await r.json()
      const v = d['dist-tags']?.latest
      const p = d.versions?.[v] || {}
      await reply(`📦 *${d.name}*\n${d.description || '-'}\n\n• Versi: ${v || '-'}\n• Lisensi: ${p.license || d.license || '-'}\n• Dependensi: ${Object.keys(p.dependencies || {}).length}\n• Update: ${String(d.time?.[v] || '-').slice(0, 10)}\nhttps://www.npmjs.com/package/${d.name}`)
    }
  }
]
