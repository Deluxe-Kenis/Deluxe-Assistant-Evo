// Member tidak aktif (port Haimiya MD). Aktivitas dipantau sejak bot masuk (lib/group/extras.js).
//   .listinaktif [hari]   .kickinaktif [hari] ya
import mod from '../../lib/group/moderation.js'
import ex from '../../lib/group/extras.js'
import access from '../../lib/access.js'

const DAY = 864e5
const MAX_KICK = 100
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const idsOf = (p) => [p.id, p.lid, p.jid, p.phoneNumber].filter(Boolean)

export default {
  platform: 'whatsapp',
  name: 'listinaktif',
  alias: ['kickinaktif'],
  category: 'group',
  group: true,
  desc: 'Daftar / keluarkan member tidak aktif (.listinaktif 7, .kickinaktif 7 ya)',

  async run({ sock, m, command, args, reply, isOwner, prefix }) {
    const check = await mod.requireAdmin(sock, m, isOwner)
    if (check.error) return reply(`❌ ${check.error}`)
    const days = Math.min(Math.max(parseInt(args.find((t) => /^\d+$/.test(t))) || 7, 1), 365)
    const confirm = args.some((t) => /^(ya|yes|y)$/i.test(t))

    const { since, seen } = ex.getActivity(m.chat)
    const tracked = (Date.now() - since) / DAY
    if (tracked < days) return reply(`Bot baru memantau aktivitas grup ini ${tracked.toFixed(1)} hari, belum cukup untuk menilai ${days} hari.\nCoba angka hari yang lebih kecil.`)

    const limit = Date.now() - days * DAY
    const me = [sock.user?.id, sock.user?.lid].map(mod.num)
    const quiet = []
    for (const p of check.meta.participants) {
      if (p.admin) continue
      const keys = idsOf(p).map(mod.num)
      if (keys.some((k) => me.includes(k))) continue
      if (access.isOwner(idsOf(p))) continue
      if (Math.max(0, ...keys.map((k) => seen[k] || 0)) >= limit) continue
      quiet.push(p)
    }
    if (!quiet.length) return reply(`Semua member sudah aktif dalam ${days} hari terakhir.`)

    if (command === 'listinaktif') {
      const shown = quiet.slice(0, 60)
      return sock.sendMessage(m.chat, {
        text: `*TIDAK AKTIF ${days} HARI* (${quiet.length})\n${shown.map((p) => `• @${mod.num(p.id)}`).join('\n')}${quiet.length > shown.length ? `\n...dan ${quiet.length - shown.length} lainnya` : ''}\n\n_Admin tidak dihitung. Keluarkan: ${prefix}kickinaktif ${days} ya_`,
        mentions: shown.map((p) => p.id)
      }, { quoted: m.msg })
    }
    if (!check.botAdmin) return reply('❌ Bot harus jadi admin untuk mengeluarkan member.')
    const targets = quiet.slice(0, MAX_KICK)
    if (!confirm) return reply(`⚠️ *${targets.length} member* tidak aktif ${days} hari akan dikeluarkan${quiet.length > MAX_KICK ? ` (dari ${quiet.length}, maks ${MAX_KICK} sekali jalan)` : ''}.\nLihat daftar: ${prefix}listinaktif ${days}\n\nKetik *${prefix}kickinaktif ${days} ya* untuk lanjut.`)

    await reply(`Mengeluarkan ${targets.length} member...`)
    let ok = 0
    for (let i = 0; i < targets.length; i += 5) {
      const res = await sock.groupParticipantsUpdate(m.chat, targets.slice(i, i + 5).map((p) => p.id), 'remove').catch(() => [])
      ok += (res || []).filter((r) => String(r.status) === '200').length
      if (i + 5 < targets.length) await sleep(2000)
    }
    return reply(`✅ Selesai. ${ok} dari ${targets.length} member dikeluarkan.`)
  }
}
