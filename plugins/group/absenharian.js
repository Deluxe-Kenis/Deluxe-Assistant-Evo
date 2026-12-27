/*
 * Absen harian + streak (port reze .absen/.topabsen; di Haimiya .absen sudah dipakai absen sesi, jadi namanya .absenharian).
 *   .absenharian   check-in hari ini (+koin; streak naik kalau tidak bolong sehari pun)
 *   .streakku      kartu streak kamu sekarang       .topabsen   peringkat streak di grup ini
 * Milestone (5, 10, 25, 50, 75, 100, 150, 200, ... 365, ...) → hadiah bonus + kartu canvas gaya TikTok.
 * Hadiah: 300 + 50/hari streak (maks 1.500) koin; bonus milestone di tabel BONUS. Koin masuk dompet game (.saldo).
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
const LABEL = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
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
  desc: 'Absen harian + streak, kartu canvas di milestone (.absenharian, .streakku, .topabsen)',

  async run({ sock, m, command, reply, prefix }) {
    const g = (store.data.groups[m.chat] ||= {})
    const me = idOf(m.sender), today = dateKey()
    const name = m.pushName || me

    if (command === 'topabsen' || command === 'topstreak') {
      const alive = (u) => (dayDiff(u.last, today) <= 1 ? u.streak : 0)
      const top = Object.entries(g).map(([id, u]) => [id, u, alive(u)]).sort((a, b) => b[2] - a[2] || b[1].total - a[1].total).slice(0, 10)
      if (!top.length || !top[0][2]) return reply(`Belum ada streak di grup ini. Mulai dengan *${prefix}absenharian*`)
      return sock.sendMessage(m.chat, { text: `🔥 *TOP STREAK ABSEN*\n\n${top.filter((t) => t[2]).map(([id, u, s], i) => `${i + 1}. @${id} — 🔥 ${s} hari (total ${u.total}x)`).join('\n')}`, mentions: top.filter((t) => t[2]).map(([, u]) => u.jid) }, { quoted: m.msg })
    }

    if (command === 'streakku' || command === 'mystreak') {
      const u = g[me]
      if (!u) return reply(`Kamu belum pernah absen. Mulai dengan *${prefix}absenharian*`)
      const alive = dayDiff(u.last, today) <= 1
      const view = { ...u, streak: alive ? u.streak : 0 }
      try { return await sendCard(sock, m, view, name, `🔥 Streak @${me}: *${view.streak} hari*${alive ? '' : '\n_Streak putus — absen lagi untuk mulai dari 1._'}`, false) }
      catch (e) { console.error('[absenharian:card]', e.message); return reply(`🔥 Streak kamu: ${view.streak} hari • terbaik ${u.best} • total ${u.total}x`) }
    }

    // check-in
    const u = (g[me] ||= { streak: 0, total: 0, best: 0, last: null, days: [], jid: m.sender })
    u.jid = m.sender
    if (u.last === today) return reply(`Kamu sudah absen hari ini ✓\n🔥 Streak: ${u.streak} hari\n_Lanjut lagi besok ya!_`)
    u.streak = u.last && dayDiff(u.last, today) === 1 ? u.streak + 1 : 1
    u.last = today; u.total++; u.best = Math.max(u.best, u.streak)
    u.days = [...(u.days || []), today].slice(-14)

    const reward = base(u.streak), bonus = BONUS[u.streak] || 0
    const w = wallet(m.sender, m.pushName); w.coin += reward + bonus; saveWallet(); store.save()

    const nx = nextMilestone(u.streak)
    const caption = `🔥 *ABSEN HARIAN* — @${me}\n\n• Streak  : ${u.streak} hari\n• Terbaik : ${u.best} hari\n• Total   : ${u.total}x\n\n🎁 Hadiah: +${fmt(reward)} koin${bonus ? `\n🏆 Bonus ${u.streak} hari: +${fmt(bonus)} koin` : ''}\n💰 Saldo: ${fmt(w.coin)}${nx ? `\n\n_Milestone berikutnya: ${nx} hari (${nx - u.streak} lagi)_` : ''}`

    if (isMilestone(u.streak)) {
      try { return await sendCard(sock, m, u, name, `${caption}\n\n🎉 *${tierOf(u.streak)[1]}!*`, true) }
      catch (e) { console.error('[absenharian:card]', e.message) }
    }
    return sock.sendMessage(m.chat, { text: caption, mentions: [m.sender] }, { quoted: m.msg })
  }
}
