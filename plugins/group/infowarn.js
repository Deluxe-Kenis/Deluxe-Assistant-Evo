// .infowarn [@user | reply | nomor] — detail peringatan (.warn) seorang member (port Haimiya AI V16).
import kit from '../../lib/group/infokit.js'
import mod from '../../lib/group/moderation.js'
const WARN_LIMIT = 3 // samakan dengan plugin "jaga" (.warn)

export default {
  platform: 'whatsapp',
  name: 'infowarn',
  alias: ['cekwarn', 'warninfo'],
  category: 'group',
  group: true,
  desc: 'Detail peringatan member: jumlah warn, sisa, dan riwayat alasan',

  async run({ sock, m, args, reply }) {
    let meta
    try { meta = await sock.groupMetadata(m.chat) } catch { return reply('❌ Gagal mengambil informasi grup.') }
    const warns = mod.getRaw(m.chat, 'warns', {})
    const log = mod.getRaw(m.chat, 'warnlog', {})
    const target = mod.targetsOf(m, args)[0] || m.sender
    const p = kit.findP(meta, target)
    const jid = p?.id || target
    const keys = [...new Set([kit.phoneOf(p, target), mod.num(target), ...(p ? kit.allIds(p, target).map(mod.num) : [])].filter(Boolean))]
    const key = keys.find((k) => warns[k]) || keys[0]
    const count = warns[key] || 0
    const say = (t) => sock.sendMessage(m.chat, { text: t, mentions: [jid] }, { quoted: m.msg })

    if (!count) return say(`✅ @${mod.num(jid)} tidak memiliki peringatan aktif di grup ini.`)

    const history = log[key] || []
    let out = `╭─❏ *DETAIL PERINGATAN* 📊\n│▣ Target : *@${mod.num(jid)}*\n│▣ Total Warn : *${count}/${WARN_LIMIT}*\n│▣ Sisa : *${Math.max(0, WARN_LIMIT - count)}* lagi sebelum dikeluarkan\n╰─────────────────❏`
    if (history.length) {
      out += '\n\n*Riwayat Pelanggaran:*\n' + history.map((w, i) => {
        const br = i === history.length - 1 ? '└' : '├'
        return `${br} *Warn ${i + 1}* [${kit.dateTimeId(w.time)}]\n  ├ 📌 *Alasan:* ${w.reason || 'Tidak ada alasan'}\n  └ 👮 *Oleh:* ${w.name || 'Admin'}`
      }).join('\n')
    }
    return say(out)
  }
}
