// Miembros inactivos (port de Haimiya MD). La actividad se monitorea desde que el bot entró (lib/group/extras.js).
//   .listinaktif [días]   .kickinaktif [días] ya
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
  desc: 'Listar / expulsar miembros inactivos (#listinaktif 7, #kickinaktif 7 ya)',

  async run({ sock, m, command, args, reply, isOwner, prefix }) {
    const check = await mod.requireAdmin(sock, m, isOwner)
    if (check.error) return reply(`❌ ${check.error}`)
    const days = Math.min(Math.max(parseInt(args.find((t) => /^\d+$/.test(t))) || 7, 1), 365)
    const confirm = args.some((t) => /^(ya|yes|y)$/i.test(t))

    const { since, seen } = ex.getActivity(m.chat)
    const tracked = (Date.now() - since) / DAY
    if (tracked < days) return reply(`El bot solo lleva ${tracked.toFixed(1)} días monitoreando la actividad de este grupo, todavía no es suficiente para evaluar ${days} días.\nPrueba con un número de días más pequeño.`)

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
    if (!quiet.length) return reply(`Todos los miembros han estado activos en los últimos ${days} días.`)

    if (command === 'listinaktif') {
      const shown = quiet.slice(0, 60)
      return sock.sendMessage(m.chat, {
        text: `*INACTIVOS ${days} DÍAS* (${quiet.length})\n${shown.map((p) => `• @${mod.num(p.id)}`).join('\n')}${quiet.length > shown.length ? `\n...y ${quiet.length - shown.length} más` : ''}\n\n_Los admins no cuentan. Expulsar: ${prefix}kickinaktif ${days} ya_`,
        mentions: shown.map((p) => p.id)
      }, { quoted: m.msg })
    }
    if (!check.botAdmin) return reply('❌ El bot debe ser admin para expulsar miembros.')
    const targets = quiet.slice(0, MAX_KICK)
    if (!confirm) return reply(`⚠️ *${targets.length} miembros* inactivos durante ${days} días serán expulsados${quiet.length > MAX_KICK ? ` (de ${quiet.length}, máx. ${MAX_KICK} por vez)` : ''}.\nVer la lista: ${prefix}listinaktif ${days}\n\nEscribe *${prefix}kickinaktif ${days} ya* para continuar.`)

    await reply(`Expulsando a ${targets.length} miembros...`)
    let ok = 0
    for (let i = 0; i < targets.length; i += 5) {
      const res = await sock.groupParticipantsUpdate(m.chat, targets.slice(i, i + 5).map((p) => p.id), 'remove').catch(() => [])
      ok += (res || []).filter((r) => String(r.status) === '200').length
      if (i + 5 < targets.length) await sleep(2000)
    }
    return reply(`✅ Terminado. ${ok} de ${targets.length} miembros expulsados.`)
  }
}
