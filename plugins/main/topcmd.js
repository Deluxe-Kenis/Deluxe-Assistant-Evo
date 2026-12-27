// #topcmd — estadísticas de comandos más populares y usuarios más activos (port de Haimiya MD). `#topcmd reset` = owner.
import bs from '../../lib/botstats.js'

const MEDAL = ['🥇', '🥈', '🥉']
const wib = (t) => new Date(t).toLocaleString('es-ES', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })

export default {
  name: 'topcmd',
  alias: ['statistikbot'],
  category: 'main',
  desc: 'Comandos más populares y usuarios más activos (#topcmd reset = owner)',

  async run({ text, isOwner, reply, mess }) {
    if (/^reset$/i.test(String(text || '').trim())) {
      if (!isOwner) return reply((mess && mess.owner) || 'Solo owner.')
      bs.resetStats()
      return reply('✅ Estadísticas de comandos reiniciadas.')
    }
    const s = bs.getStats()
    if (!s.total) return reply('Aún no hay comandos registrados.')
    const cmds = s.commands.slice(0, 10).map(([k, n], i) => `${MEDAL[i] || `${i + 1}.`} ${k} — ${n}x`).join('\n')
    const users = s.users.slice(0, 5).map(([k, n], i) => `${MEDAL[i] || `${i + 1}.`} ${k} — ${n} comandos`).join('\n')
    return reply(
      `*▢ ESTADÍSTICAS DEL BOT*\n\n` +
      `Total de comandos : ${s.total.toLocaleString('es-ES')}\n` +
      `Hoy               : ${s.today.toLocaleString('es-ES')}\n` +
      `Contado desde ${wib(s.since)}\n\n` +
      `*Comandos más populares*\n${cmds}\n\n*Usuarios más activos*\n${users}`
    )
  }
}
