// .infowarn [@user | responder | número] — detalle de las advertencias (.warn) de un miembro (port de Haimiya AI V16).
import kit from '../../lib/group/infokit.js'
import mod from '../../lib/group/moderation.js'
const WARN_LIMIT = 3 // igual que en el plugin "jaga" (.warn)

export default {
  platform: 'whatsapp',
  name: 'infowarn',
  alias: ['cekwarn', 'warninfo'],
  category: 'group',
  group: true,
  desc: 'Detalle de advertencias de un miembro: cantidad de warn, restantes y historial de motivos',

  async run({ sock, m, args, reply }) {
    let meta
    try { meta = await sock.groupMetadata(m.chat) } catch { return reply('❌ No se pudo obtener la información del grupo.') }
    const warns = mod.getRaw(m.chat, 'warns', {})
    const log = mod.getRaw(m.chat, 'warnlog', {})
    const target = mod.targetsOf(m, args)[0] || m.sender
    const p = kit.findP(meta, target)
    const jid = p?.id || target
    const keys = [...new Set([kit.phoneOf(p, target), mod.num(target), ...(p ? kit.allIds(p, target).map(mod.num) : [])].filter(Boolean))]
    const key = keys.find((k) => warns[k]) || keys[0]
    const count = warns[key] || 0
    const say = (t) => sock.sendMessage(m.chat, { text: t, mentions: [jid] }, { quoted: m.msg })

    if (!count) return say(`✅ @${mod.num(jid)} no tiene advertencias activas en este grupo.`)

    const history = log[key] || []
    let out = `╭─❏ *DETALLE DE ADVERTENCIAS* 📊\n│▣ Objetivo : *@${mod.num(jid)}*\n│▣ Total Warn : *${count}/${WARN_LIMIT}*\n│▣ Restantes : *${Math.max(0, WARN_LIMIT - count)}* antes de ser expulsado\n╰─────────────────❏`
    if (history.length) {
      out += '\n\n*Historial de infracciones:*\n' + history.map((w, i) => {
        const br = i === history.length - 1 ? '└' : '├'
        return `${br} *Warn ${i + 1}* [${kit.dateTimeId(w.time)}]\n  ├ 📌 *Motivo:* ${w.reason || 'Sin motivo'}\n  └ 👮 *Por:* ${w.name || 'Admin'}`
      }).join('\n')
    }
    return say(out)
  }
}
