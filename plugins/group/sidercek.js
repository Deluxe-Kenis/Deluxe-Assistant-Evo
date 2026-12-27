// .sidercek [hari] — daftar member yang tidak pernah/lama tidak chat (silent reader). Admin grup saja (port Haimiya MD).
// Data dari pemantau aktivitas bot (lib/group/extras.js); hanya mencakup waktu sejak bot memantau grup ini.
import kit from '../../lib/group/infokit.js'
import ex from '../../lib/group/extras.js'
import mod from '../../lib/group/moderation.js'
import access from '../../lib/access.js'

export default {
  platform: 'whatsapp',
  name: 'sidercek',
  alias: ['cekslider', 'ceksider'],
  category: 'group',
  group: true,
  desc: 'Cek member silent reader (.sidercek 7 = tidak chat 7 hari terakhir)',

  async run({ sock, m, args, prefix, reply, isOwner }) {
    const check = await mod.requireAdmin(sock, m, isOwner)
    if (check.error) return reply(`❌ ${check.error}`)

    const days = Math.min(Math.max(parseInt(args.find((t) => /^\d+$/.test(t))) || 7, 1), 365)
    const { since, seen } = ex.getActivity(m.chat)
    const tracked = (Date.now() - since) / kit.DAY
    if (tracked < 1 / 24) return reply(`Bot baru memantau grup ini ${Math.round(tracked * 1440)} menit, belum cukup untuk menilai. Coba lagi nanti.`)

    const window = Math.min(days, tracked)
    const limitAt = Date.now() - window * kit.DAY
    const me = [sock.user && sock.user.id, sock.user && sock.user.lid].map(mod.num)
    const sider = [], aktif = []
    let admins = 0
    for (const p of check.meta.participants) {
      if (kit.isAdminP(p)) { admins++; continue }
      const keys = kit.idsOf(p).map(mod.num)
      if (keys.some((k) => me.includes(k))) continue
      if (access.isOwner(kit.idsOf(p))) continue
      const last = Math.max(0, ...keys.map((k) => seen[k] || 0))
      if (last >= limitAt) aktif.push(p)
      else sider.push({ p, last })
    }

    sider.sort((a, b) => a.last - b.last)
    const shown = sider.slice(0, 60)
    const note = tracked < days ? `\n_Catatan: bot baru memantau ${tracked.toFixed(1)} hari, jadi jendela yang dinilai ${window.toFixed(1)} hari._` : ''
    const list = shown.length
      ? shown.map(({ p, last }, i) => `${i + 1}. @${kit.phoneOf(p)} — ${last ? kit.ago(Date.now() - last) : 'belum pernah chat'}`).join('\n')
      : 'Tidak ada. Semua member aktif. 🎉'

    return sock.sendMessage(m.chat, {
      text: `👻 *CEK SIDER* (${days} hari)\n\n👥 Aktif : ${aktif.length}\n🕵️ Sider : ${sider.length}\n🛡️ Admin (tidak dihitung) : ${admins}\n\n${list}${sider.length > shown.length ? `\n...dan ${sider.length - shown.length} lainnya` : ''}${note}\n\n_Keluarkan yang tidak aktif: ${prefix}kickinaktif ${days} ya_`,
      mentions: shown.map(({ p }) => p.id)
    }, { quoted: m.msg })
  }
}
