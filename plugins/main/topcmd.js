// .topcmd — statistik command terpopuler & user paling aktif (port Haimiya MD). `.topcmd reset` = owner.
import bs from '../../lib/botstats.js'

const MEDAL = ['🥇', '🥈', '🥉']
const wib = (t) => new Date(t).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })

export default {
  name: 'topcmd',
  alias: ['statistikbot'],
  category: 'main',
  desc: 'Command terpopuler & user paling aktif (.topcmd reset = owner)',

  async run({ text, isOwner, reply, mess }) {
    if (/^reset$/i.test(String(text || '').trim())) {
      if (!isOwner) return reply((mess && mess.owner) || 'Khusus owner.')
      bs.resetStats()
      return reply('✅ Statistik command di-reset.')
    }
    const s = bs.getStats()
    if (!s.total) return reply('Belum ada command yang tercatat.')
    const cmds = s.commands.slice(0, 10).map(([k, n], i) => `${MEDAL[i] || `${i + 1}.`} ${k} — ${n}x`).join('\n')
    const users = s.users.slice(0, 5).map(([k, n], i) => `${MEDAL[i] || `${i + 1}.`} ${k} — ${n} command`).join('\n')
    return reply(
      `*▢ STATISTIK BOT*\n\n` +
      `Total command : ${s.total.toLocaleString('id-ID')}\n` +
      `Hari ini      : ${s.today.toLocaleString('id-ID')}\n` +
      `Dihitung sejak ${wib(s.since)}\n\n` +
      `*Command terpopuler*\n${cmds}\n\n*User paling aktif*\n${users}`
    )
  }
}
