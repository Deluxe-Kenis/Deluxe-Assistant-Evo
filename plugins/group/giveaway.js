// Sorteo de grupo (port de Haimiya MD, sin sistema de dinero). El premio es texto libre.
//   .giveaway Premio | 10m | 2   .ikut   .gapeserta   .gaend   .gabatal
import mod from '../../lib/group/moderation.js'
import ex from '../../lib/group/extras.js'

export default {
  platform: 'whatsapp',
  name: 'giveaway',
  alias: ['ikut', 'gapeserta', 'gaend', 'gabatal'],
  category: 'group',
  group: true,
  desc: 'Sorteo de grupo (#giveaway Premio | 10m | 2, #ikut, #gapeserta, #gaend, #gabatal)',
  init() { ex.startScheduler() },

  async run({ sock, m, command, text, reply, isOwner, prefix }) {
    const g = ex.giveawayOf(m.chat)
    const active = g && !g.done
    const me = ex.num(m.sender)
    const say = (t, jids = []) => sock.sendMessage(m.chat, { text: t, mentions: jids }, { quoted: m.msg })

    if (command === 'giveaway') {
      const check = await mod.requireAdmin(sock, m, isOwner)
      if (check.error) return reply(`❌ ${check.error}`)
      if (active) return reply(`Todavía hay un sorteo en curso (premio: ${g.prize}). Termínalo con ${prefix}gaend`)
      const [prize, dur, win] = String(text).split('|').map((s) => s.trim())
      const ms = ex.parseDuration(dur)
      if (!prize || !ms) return reply(`Formato:\n${prefix}giveaway Premio | 10m | 2\n\n• Duración: 30s, 10m, 2h, 1d\n• Número de ganadores opcional (por defecto 1, máx. 20)`)
      const winners = Math.min(Math.max(parseInt(win) || 1, 1), 20)
      ex.setGiveaway(m.chat, { prize, until: Date.now() + ms, winners, users: {}, by: me, done: false })
      return reply(`🎁 *¡SORTEO INICIADO!*\n\nPremio      : ${prize}\nGanadores   : ${winners}\nTermina en  : ${ex.formatDuration(ms)}\n\nParticipa escribiendo *${prefix}ikut*`)
    }
    if (!active) return reply('No hay ningún sorteo activo.')

    if (command === 'ikut') {
      if (Date.now() >= g.until) return ex.finishGiveaway(sock, m.chat)
      if (g.users[me]) return reply('Ya estás registrado 👍')
      g.users[me] = { jid: m.sender, name: m.pushName || me }
      ex.save()
      return say(`✅ @${me} ya participa en el sorteo. Total de participantes: *${Object.keys(g.users).length}*`, [m.sender])
    }
    if (command === 'gapeserta') {
      const ids = Object.keys(g.users)
      return say(`🎁 *${g.prize}*\n⏳ Quedan ${ex.formatDuration(g.until - Date.now())}\n👥 Participantes: ${ids.length}${ids.length ? '\n\n' + ids.slice(0, 40).map((i) => `• @${i}`).join('\n') : ''}`, ids.slice(0, 40).map((i) => g.users[i].jid))
    }
    const check = await mod.requireAdmin(sock, m, isOwner)
    if (check.error) return reply(`❌ ${check.error}`)
    if (command === 'gaend') return ex.finishGiveaway(sock, m.chat)
    if (command === 'gabatal') { g.done = true; ex.save(); return reply('Sorteo cancelado.') }
  }
}
