// Giveaway grup (port Haimiya MD, tanpa sistem uang). Hadiah berupa teks bebas.
//   .giveaway Hadiah | 10m | 2   .ikut   .gapeserta   .gaend   .gabatal
import mod from '../../lib/group/moderation.js'
import ex from '../../lib/group/extras.js'

export default {
  platform: 'whatsapp',
  name: 'giveaway',
  alias: ['ikut', 'gapeserta', 'gaend', 'gabatal'],
  category: 'group',
  group: true,
  desc: 'Giveaway grup (.giveaway Hadiah | 10m | 2, .ikut, .gapeserta, .gaend, .gabatal)',
  init() { ex.startScheduler() },

  async run({ sock, m, command, text, reply, isOwner, prefix }) {
    const g = ex.giveawayOf(m.chat)
    const active = g && !g.done
    const me = ex.num(m.sender)
    const say = (t, jids = []) => sock.sendMessage(m.chat, { text: t, mentions: jids }, { quoted: m.msg })

    if (command === 'giveaway') {
      const check = await mod.requireAdmin(sock, m, isOwner)
      if (check.error) return reply(`❌ ${check.error}`)
      if (active) return reply(`Masih ada giveaway berjalan (hadiah: ${g.prize}). Akhiri dengan ${prefix}gaend`)
      const [prize, dur, win] = String(text).split('|').map((s) => s.trim())
      const ms = ex.parseDuration(dur)
      if (!prize || !ms) return reply(`Format:\n${prefix}giveaway Hadiah | 10m | 2\n\n• Durasi: 30s, 10m, 2h, 1d\n• Jumlah pemenang opsional (default 1, maks 20)`)
      const winners = Math.min(Math.max(parseInt(win) || 1, 1), 20)
      ex.setGiveaway(m.chat, { prize, until: Date.now() + ms, winners, users: {}, by: me, done: false })
      return reply(`🎁 *GIVEAWAY DIMULAI!*\n\nHadiah   : ${prize}\nPemenang : ${winners}\nBerakhir : ${ex.formatDuration(ms)} lagi\n\nIkut dengan mengetik *${prefix}ikut*`)
    }
    if (!active) return reply('Tidak ada giveaway aktif.')

    if (command === 'ikut') {
      if (Date.now() >= g.until) return ex.finishGiveaway(sock, m.chat)
      if (g.users[me]) return reply('Kamu sudah terdaftar 👍')
      g.users[me] = { jid: m.sender, name: m.pushName || me }
      ex.save()
      return say(`✅ @${me} resmi ikut giveaway! Total peserta: *${Object.keys(g.users).length}*`, [m.sender])
    }
    if (command === 'gapeserta') {
      const ids = Object.keys(g.users)
      return say(`🎁 *${g.prize}*\n⏳ Sisa ${ex.formatDuration(g.until - Date.now())}\n👥 Peserta: ${ids.length}${ids.length ? '\n\n' + ids.slice(0, 40).map((i) => `• @${i}`).join('\n') : ''}`, ids.slice(0, 40).map((i) => g.users[i].jid))
    }
    const check = await mod.requireAdmin(sock, m, isOwner)
    if (check.error) return reply(`❌ ${check.error}`)
    if (command === 'gaend') return ex.finishGiveaway(sock, m.chat)
    if (command === 'gabatal') { g.done = true; ex.save(); return reply('Giveaway dibatalkan.') }
  }
}
