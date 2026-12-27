// cr: rzplus md saca
// .habit — pelacak kebiasaan dengan streak harian
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import _m197 from '../../lib/hm/store.js'
const { createStore } = _m197
import _m198 from '../../lib/hm/fx.js'
const { userOf, today, bar } = _m198
const store = createStore('habit', { users: {} })
const yest = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date(Date.now() - 864e5))
export default {
  name: 'habit', command: ['habit', 'kebiasaan', 'streak'], category: 'tools', emoji: '🔥', desc: 'Pelacak kebiasaan & streak harian', usage: 'add <nama> | done <no> | list | del <no>',
  run: async ({ sock, m, sender, args, prefix, reply }) => {
    const me = userOf(sender); const list = (store.data.users[me] ||= [])
    const sub = (args[0] || 'list').toLowerCase()
    if (sub === 'add') {
      const name = args.slice(1).join(' ').trim()
      if (!name || name.length > 40) return reply(`Contoh: ${prefix}habit add Olahraga pagi`)
      if (list.length >= 12) return reply('Maksimal 12 kebiasaan.')
      list.push({ name, last: '', streak: 0, best: 0, total: 0 }); store.save()
      return reply(`✅ Kebiasaan *${name}* ditambahkan.\nCentang tiap hari: ${prefix}habit done ${list.length}`)
    }
    if (sub === 'done' || sub === 'cek') {
      const h = list[parseInt(args[1], 10) - 1]
      if (!h) return reply(`Nomor tidak ada. Lihat ${prefix}habit list`)
      if (h.last === today()) return reply(`Sudah dicentang hari ini. Streak: 🔥 ${h.streak}`)
      h.streak = h.last === yest() ? h.streak + 1 : 1; h.best = Math.max(h.best, h.streak); h.total++; h.last = today(); store.save()
      const doneTxt = `🔥 *${h.name}* selesai hari ini!\n▬ *Streak:* ${h.streak} hari\n▬ *Rekor:* ${h.best} hari\n▬ *Total:* ${h.total}x${h.streak % 7 === 0 ? '\n🎉 Streak 7 hari berlipat — keren!' : ''}`
      const sc = require('../../lib/canvas/streakCard')
      if (sc.isMilestone(h.streak) && sock && m) {
        try {
          const fs = require('fs'), path = require('path')
          let avatar = null
          try { const r = await fetch(await sock.profilePictureUrl(m.sender, 'image')); if (r.ok) avatar = Buffer.from(await r.arrayBuffer()) } catch {}
          if (!avatar) try { avatar = fs.readFileSync(path.join(__dirname, '..', '..', 'assets', 'default-avatar.jpg')) } catch {}
          const lab = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
          const days = Array.from({ length: 7 }, (_, i) => { const back = 6 - i; return { label: lab[new Date(Date.now() - back * 864e5).getDay()], done: back < h.streak } })
          const png = await sc.renderStreakCard({ name: m.pushName || 'Kamu', streak: h.streak, best: h.best, total: h.total, avatar, days, milestone: true })
          return await sock.sendMessage(m.chat, { image: png, caption: doneTxt + `\n\n🎉 *${sc.tierOf(h.streak)[1]}!*` }, { quoted: m.msg })
        } catch (e) { console.error('[habit:card]', e.message) }
      }
      return reply(doneTxt)
    }
    if (sub === 'del' || sub === 'hapus') {
      const i = parseInt(args[1], 10) - 1
      if (!list[i]) return reply('Nomor tidak ada.')
      const [g] = list.splice(i, 1); store.save(); return reply(`🗑️ Dihapus: ${g.name}`)
    }
    if (!list.length) return reply(`🔥 *HABIT TRACKER*\n\nBelum ada kebiasaan.\n➥ ${prefix}habit add Minum air 8 gelas\n➥ ${prefix}habit done 1`)
    const doneToday = list.filter((h) => h.last === today()).length
    await reply(`🔥 *HABIT TRACKER*\n\n▬ *Hari ini:* ${doneToday}/${list.length}\n${bar((doneToday / list.length) * 100, 12)} ${Math.round((doneToday / list.length) * 100)}%\n\n${list.map((h, i) => { const alive = h.last === today() || h.last === yest(); return `${h.last === today() ? '✅' : '⬜'} ${i + 1}. ${h.name} — 🔥 ${alive ? h.streak : 0} (rekor ${h.best})` }).join('\n')}\n\n💡 ${prefix}habit done <no>`)
  }
}
