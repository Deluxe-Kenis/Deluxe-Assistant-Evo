/*
 * Asistencia diaria + racha (port reze .absen/.topabsen; en Haimiya .absen ya se usa para asistencia de sesión, por eso se llama .absenharian).
 *   .absenharian   check-in de hoy (+monedas; la racha sube si no faltaste ni un día)
 *   .streakku      tarjeta de tu racha actual       .topabsen   ranking de rachas de este grupo
 * Hitos (5, 10, 25, 50, 75, 100, 150, 200, ... 365, ...) → recompensa extra + tarjeta canvas estilo TikTok.
 * Recompensa: 300 + 50/día de racha (máx. 1.500) monedas; bono de hito en la tabla BONUS. Las monedas entran a la cartera del juego (.saldo).
 */
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import _m115 from '../../lib/hm/store.js'
const { createStore } = _m115
import _m116 from '../../lib/games/common.js'
const { wallet, save: saveWallet, fmt } = _m116
import _m117 from '../../lib/canvas/streakCard.js'
const { renderStreakCard, isMilestone, tierOf } = _m117

const store = createStore('absenharian', { groups: {} })
const BONUS = { 5: 1000, 7: 2000, 10: 2500, 14: 5000, 25: 8000, 30: 15000, 50: 25000, 60: 30000, 75: 40000, 100: 60000, 150: 100000, 200: 150000, 365: 400000 }
const base = (s) => Math.min(300 + s * 50, 1500)
const nextMilestone = (s) => [5, 10, 25, 50, 75, 100, 150, 200, 365, 500, 730, 1000].find((d) => d > s)

const tz = () => global.timezone || 'Asia/Jakarta'
const dateKey = (t = Date.now()) => new Intl.DateTimeFormat('en-CA', { timeZone: tz() }).format(new Date(t)) // YYYY-MM-DD
const dayDiff = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5)
const shift = (key, d) => new Date(Date.parse(key + 'T00:00:00Z') + d * 864e5).toISOString().slice(0, 10)
const LABEL = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const label = (key) => LABEL[new Date(key + 'T00:00:00Z').getUTCDay()]
const idOf = (jid) => String(jid || '').split('@')[0].split(':')[0]

function weekDays(u, today) {
  const set = new Set(u.days || [])
  return Array.from({ length: 7 }, (_, i) => { const k = shift(today, i - 6); return { label: label(k), done: set.has(k) } })
}

async function avatarOf(sock, jid) {
  try {
    const url = await sock.profilePictureUrl(jid, 'image')
    const r = await fetch(url); if (r.ok) return Buffer.from(await r.arrayBuffer())
  } catch {}
  try { return fs.readFileSync(path.join(__dirname, '..', '..', 'assets', 'default-avatar.jpg')) } catch { return null }
}

async function sendCard(sock, m, u, name, caption, milestone) {
  const today = dateKey()
  const png = await renderStreakCard({ name, streak: u.streak, best: u.best, total: u.total, avatar: await avatarOf(sock, m.sender), days: weekDays(u, today), milestone })
  return sock.sendMessage(m.chat, { image: png, caption, mentions: [m.sender] }, { quoted: m.msg })
}

export default {
  platform: 'whatsapp',
  name: 'absenharian',
  alias: ['checkin', 'absenstreak', 'streakku', 'mystreak', 'topabsen', 'topstreak'],
  category: 'group',
  group: true,
  desc: 'Asistencia diaria + racha, tarjeta canvas al alcanzar hitos (#absenharian, #streakku, #topabsen)',

  async run({ sock, m, command, reply, prefix }) {
    const g = (store.data.groups[m.chat] ||= {})
    const me = idOf(m.sender), today = dateKey()
    const name = m.pushName || me

    if (command === 'topabsen' || command === 'topstreak') {
      const alive = (u) => (dayDiff(u.last, today) <= 1 ? u.streak : 0)
      const top = Object.entries(g).map(([id, u]) => [id, u, alive(u)]).sort((a, b) => b[2] - a[2] || b[1].total - a[1].total).slice(0, 10)
      if (!top.length || !top[0][2]) return reply(`Aún no hay rachas en este grupo. Empieza con *${prefix}absenharian*`)
      return sock.sendMessage(m.chat, { text: `🔥 *TOP RACHAS DE ASISTENCIA*\n\n${top.filter((t) => t[2]).map(([id, u, s], i) => `${i + 1}. @${id} — 🔥 ${s} días (total ${u.total}x)`).join('\n')}`, mentions: top.filter((t) => t[2]).map(([, u]) => u.jid) }, { quoted: m.msg })
    }

    if (command === 'streakku' || command === 'mystreak') {
      const u = g[me]
      if (!u) return reply(`Todavía no has registrado asistencia. Empieza con *${prefix}absenharian*`)
      const alive = dayDiff(u.last, today) <= 1
      const view = { ...u, streak: alive ? u.streak : 0 }
      try { return await sendCard(sock, m, view, name, `🔥 Racha de @${me}: *${view.streak} días*${alive ? '' : '\n_Se rompió la racha — vuelve a registrarte para empezar de 1._'}`, false) }
      catch (e) { console.error('[absenharian:card]', e.message); return reply(`🔥 Tu racha: ${view.streak} días • mejor: ${u.best} • total: ${u.total}x`) }
    }

    // check-in
    const u = (g[me] ||= { streak: 0, total: 0, best: 0, last: null, days: [], jid: m.sender })
    u.jid = m.sender
    if (u.last === today) return reply(`Ya te registraste hoy ✓\n🔥 Racha: ${u.streak} días\n_¡Vuelve mañana!_`)
    u.streak = u.last && dayDiff(u.last, today) === 1 ? u.streak + 1 : 1
    u.last = today; u.total++; u.best = Math.max(u.best, u.streak)
    u.days = [...(u.days || []), today].slice(-14)

    const reward = base(u.streak), bonus = BONUS[u.streak] || 0
    const w = wallet(m.sender, m.pushName); w.coin += reward + bonus; saveWallet(); store.save()

    const nx = nextMilestone(u.streak)
    const caption = `🔥 *ASISTENCIA DIARIA* — @${me}\n\n• Racha    : ${u.streak} días\n• Récord   : ${u.best} días\n• Total    : ${u.total}x\n\n🎁 Recompensa: +${fmt(reward)} monedas${bonus ? `\n🏆 Bono por ${u.streak} días: +${fmt(bonus)} monedas` : ''}\n💰 Saldo: ${fmt(w.coin)}${nx ? `\n\n_Próximo hito: ${nx} días (te faltan ${nx - u.streak})_` : ''}`

    if (isMilestone(u.streak)) {
      try { return await sendCard(sock, m, u, name, `${caption}\n\n🎉 *${tierOf(u.streak)[1]}!*`, true) }
      catch (e) { console.error('[absenharian:card]', e.message) }
    }
    return sock.sendMessage(m.chat, { text: caption, mentions: [m.sender] }, { quoted: m.msg })
  }
}
