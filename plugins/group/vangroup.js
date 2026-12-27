/*
 * Funciones de grupo de reze que aún no estaban en Haimiya (reescritas de forma nativa):
 *   .listmember  .tagmember <mensaje>  .groupstats  .cekasalmember  .topchat [reset]  .tagsider [mensaje]
 *   .rules  .setrules <texto>  .resetrules      .resetwelcome  .resetgoodbye
 *   .fullpp (responder/enviar imagen → foto de perfil del grupo sin recortar; owner en privado = foto del bot)
 *   .selfthisgc / .publicthisgc (anula el modo del bot solo para este grupo)
 * El contador de mensajes para .topchat lo registra lib/group/extras.js desde que se instaló esta función.
 */
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import _m118 from '../../lib/hm/store.js'
const { createStore } = _m118
import mod from '../../lib/group/moderation.js'
import ex from '../../lib/group/extras.js'
import gcmode from '../../lib/group/gcmode.js'
import welcomeStore from '../../lib/group/welcomeStore.js'

const rulesDb = createStore('grouprules', { groups: {} })
const DEFAULT_RULES = `*📜 NORMAS DEL GRUPO*\n\n1. Respetar a los demás miembros\n2. Prohibido spam, flood y promociones sin permiso\n3. Prohibido contenido discriminatorio, pornografía y violencia\n4. Prohibido compartir enlaces al azar\n5. Sigue las indicaciones de los admins\n\n_Los admins pueden cambiar las normas con #setrules <texto>_`
const ALIAS = {
  listmember: ['memberlist', 'daftarmember', 'listanggota'], tagmember: ['member', 'members'], groupstats: ['statsgrup', 'statsgroup', 'groupsummary'],
  cekasalmember: ['asalmember'], topchat: ['topaktif', 'aktif'], tagsider: [],
  rules: ['rulesgrup'], setrules: ['setrulesgrup'], resetrules: ['resetrulesgrup'], resetwelcome: [], resetgoodbye: [],
  fullpp: [], selfthisgc: [], publicthisgc: []
}
const CANON = Object.fromEntries(Object.entries(ALIAS).flatMap(([k, v]) => [[k, k], ...v.map((a) => [a, k])]))

// código de país → nombre (coincidencia por prefijo más largo)
const CC = { 62: 'Indonesia', 60: 'Malasia', 65: 'Singapur', 63: 'Filipinas', 66: 'Tailandia', 84: 'Vietnam', 91: 'India', 92: 'Pakistán', 880: 'Bangladés', 81: 'Japón', 82: 'Corea del Sur', 86: 'China', 971: 'EAU', 966: 'Arabia Saudita', 90: 'Turquía', 20: 'Egipto', 234: 'Nigeria', 44: 'Reino Unido', 55: 'Brasil', 7: 'Rusia/Kazajistán', 1: 'EE. UU./Canadá', 61: 'Australia', 49: 'Alemania', 33: 'Francia', 31: 'Países Bajos', 673: 'Brunéi', 670: 'Timor Oriental' }
const countryOf = (n) => { for (let l = 3; l >= 1; l--) if (CC[n.slice(0, l)]) return CC[n.slice(0, l)]; return 'Otros' }

const digits = (v) => String(v || '').split('@')[0].split(':')[0].replace(/\D/g, '')
const phoneJid = (p) => p.phoneNumber || p.jid || p.id // JID usado para la mención
const shown = (p) => digits(p.phoneNumber || p.jid || p.id)
const isAdm = (p) => p.admin === 'admin' || p.admin === 'superadmin'
const idsOf = (p) => [p.id, p.lid, p.jid, p.phoneNumber].filter(Boolean).map(digits)

async function downloadImage(m) {
  const b = require('@whiskeysockets/baileys')
  const content = b.normalizeMessageContent(m.quoted?.message || m.message)
  const img = content?.imageMessage
  if (!img) return null
  const stream = await b.downloadContentFromMessage(img, 'image')
  const chunks = []; for await (const c of stream) chunks.push(c)
  return Buffer.concat(chunks)
}

export default {
  platform: 'whatsapp',
  name: 'listmember',
  alias: Object.keys(CANON).filter((k) => k !== 'listmember'),
  category: 'group',
  group: true,
  desc: 'Funciones de grupo: #listmember #tagmember #groupstats #topchat #rules #fullpp #selfthisgc ...',

  async run({ sock, m, command, args, text, reply, prefix, isOwner }) {
    const cmd = CANON[command] || command
    const send = (t, mentions = []) => sock.sendMessage(m.chat, { text: t, mentions }, { quoted: m.msg })

    // fullpp se permite en privado (owner); el resto es solo para grupos
    if (cmd === 'fullpp' && !m.isGroup) {
      if (!isOwner) return reply('❌ En chat privado solo el owner.')
      const buf = await downloadImage(m)
      if (!buf) return reply(`Responde a una imagen (o envía una imagen con el texto ${prefix}fullpp).`)
      const out = await require('sharp')(buf).resize(720, 720, { fit: 'contain', background: '#ffffff' }).jpeg({ quality: 90 }).toBuffer()
      await sock.updateProfilePicture(sock.user.id, out)
      return reply('✅ Foto de perfil del bot cambiada.')
    }
    if (!m.isGroup) return reply('Este comando se usa dentro de un grupo.')

    const needAdmin = ['tagmember', 'tagsider', 'setrules', 'resetrules', 'resetwelcome', 'resetgoodbye', 'fullpp', 'selfthisgc', 'publicthisgc'].includes(cmd) || (cmd === 'topchat' && /^reset$/i.test(args[0] || ''))
    const chk = await mod.requireAdmin(sock, m, isOwner)
    if (needAdmin && chk.error) return reply(`❌ ${chk.error}`)
    const meta = chk.meta || await sock.groupMetadata(m.chat).catch(() => null)
    if (!meta) return reply('❌ No se pudieron obtener los datos del grupo.')
    const parts = meta.participants || []
    const botNum = digits(sock.user?.id), senderIds = [m.sender, ...(m.altIds || [])].map(digits)

    switch (cmd) {
      case 'listmember': {
        const lines = parts.map((p, i) => `${i + 1}. ${p.admin === 'superadmin' ? '♕ Dueño' : p.admin ? '✦ Admin' : '◉ Miembro'} @${shown(p)}`)
        return send(`◉ *LISTA DE MIEMBROS*\n\nGrupo: *${meta.subject || '-'}*\nTotal: *${parts.length}*\n\n${lines.join('\n')}`, parts.map(phoneJid))
      }

      case 'tagmember': {
        const list = parts.filter((p) => !isAdm(p) && !idsOf(p).includes(botNum) && !idsOf(p).some((x) => senderIds.includes(x)))
        if (!list.length) return reply('✗ No hay miembros normales (no admin) para etiquetar.')
        const body = text.trim() || '¡Hola, miembros!'
        return send(`${body}\n\n${list.map((p) => `@${shown(p)}`).join(' ')}`, list.map(phoneJid))
      }

      case 'groupstats': {
        const admins = parts.filter(isAdm), owner = parts.find((p) => p.admin === 'superadmin')
        const a = ex.getActivity(m.chat), total = Object.values(a.count || {}).reduce((x, y) => x + y, 0)
        const days = Math.max(1, Math.round((Date.now() - a.since) / 864e5))
        return send(`▥ *ESTADÍSTICAS DEL GRUPO*\n\n◉ Miembros totales: *${parts.length}*\n✦ Admins: *${admins.length}*\n◉ Miembros: *${parts.length - admins.length}*\n♕ Dueño del grupo: *${owner ? '@' + shown(owner) : '-'}*\n💬 Mensajes registrados: *${total}* (últimos ${days} días monitoreados)\n⌁ ID: \`${m.chat}\``, owner ? [phoneJid(owner)] : [])
      }

      case 'cekasalmember': {
        const tally = {}; let unknown = 0
        for (const p of parts) { const n = digits(p.phoneNumber || p.jid || (String(p.id).endsWith('@lid') ? '' : p.id)); if (!n) { unknown++; continue } const c = countryOf(n); tally[c] = (tally[c] || 0) + 1 }
        const rows = Object.entries(tally).sort((a, b) => b[1] - a[1])
        return reply(`🌍 *ORIGEN DE LOS MIEMBROS*\n\n${rows.map(([c, n]) => `• ${c}: ${n}`).join('\n') || '—'}${unknown ? `\n• Desconocido (ID oculto): ${unknown}` : ''}\n\nTotal: ${parts.length}`)
      }

      case 'topchat': {
        const a = ex.getActivity(m.chat)
        if (/^reset$/i.test(args[0] || '')) { a.count = {}; a.since = Date.now(); return reply('✅ Estadísticas de actividad del grupo restablecidas.') }
        const rows = Object.entries(a.count || {}).sort((x, y) => y[1] - x[1]).slice(0, 10)
        if (!rows.length) return reply('Todavía no hay datos de actividad en este grupo. Los datos se registran desde que esta función está activa.')
        const total = Object.values(a.count).reduce((x, y) => x + y, 0)
        return send(`*▥ MIEMBROS MÁS ACTIVOS*\n\n${rows.map(([n, c], i) => `${['🥇', '🥈', '🥉'][i] || `${i + 1}.`} @${n} — ${c} mensajes`).join('\n')}\n\nTotal de mensajes registrados: ${total}`, rows.map(([n]) => `${n}@s.whatsapp.net`))
      }

      case 'tagsider': {
        const seen = new Set(Object.keys(ex.getActivity(m.chat).seen || {}))
        const silent = parts.filter((p) => !idsOf(p).includes(botNum) && !idsOf(p).some((x) => seen.has(x)))
        if (!silent.length) return reply('Todos los miembros ya han escrito alguna vez. ¡Grupo vivo! ✦')
        const list = silent.slice(0, 50)
        return send(`${text.trim() || '¡Vamos, participa, no te quedes callado~'}\n\n${list.map((p) => `@${shown(p)}`).join(' ')}${silent.length > list.length ? `\n(+${silent.length - list.length} más)` : ''}`, list.map(phoneJid))
      }

      case 'rules': return send(rulesDb.data.groups[m.chat] || DEFAULT_RULES)
      case 'setrules': {
        const t = (text.trim() || m.quoted?.text || '').trim()
        if (!t) return reply(`Ejemplo:\n${prefix}setrules 1. Sin spam\n2. Respetar a los demás`)
        rulesDb.data.groups[m.chat] = t; rulesDb.save()
        return reply(`✅ Normas del grupo actualizadas. Míralas con ${prefix}rules`)
      }
      case 'resetrules': { delete rulesDb.data.groups[m.chat]; rulesDb.save(); return reply('✅ Normas restablecidas a las predeterminadas.') }

      case 'resetwelcome':
      case 'resetgoodbye': {
        const field = cmd === 'resetwelcome' ? 'welcome' : 'goodbye'
        if (!welcomeStore.get(m.chat)[field]) return reply(`✗ El texto de ${field === 'welcome' ? 'bienvenida' : 'despedida'} ya es el predeterminado.`)
        welcomeStore.set(m.chat, { [field]: undefined })
        return reply(`✅ Texto de ${field === 'welcome' ? 'bienvenida' : 'despedida'} restablecido al predeterminado.`)
      }

      case 'fullpp': {
        if (!chk.botAdmin) return reply('❌ Haz admin al bot primero.')
        const buf = await downloadImage(m)
        if (!buf) return reply(`Responde a una imagen (o envía una imagen con el texto ${prefix}fullpp).`)
        const out = await require('sharp')(buf).resize(720, 720, { fit: 'contain', background: '#ffffff' }).jpeg({ quality: 90 }).toBuffer()
        await sock.updateProfilePicture(m.chat, out)
        return reply('✅ Foto del grupo cambiada (imagen completa, sin recortar).')
      }

      case 'selfthisgc': {
        if (gcmode.isSelf(m.chat)) return reply(`ⓘ Este grupo ya está en modo *self*. Ábrelo con ${prefix}publicthisgc`)
        gcmode.set(m.chat, 'self')
        return reply(`🔒 *Modo self* para este grupo: el bot solo responde al owner.\nLos demás grupos no se ven afectados.\nAbrir de nuevo: ${prefix}publicthisgc`)
      }
      case 'publicthisgc': {
        if (gcmode.isPublic(m.chat)) return reply(`ⓘ Este grupo ya está en modo *public*. Ciérralo con ${prefix}selfthisgc`)
        gcmode.set(m.chat, 'public')
        return reply(`🌐 *Modo public* para este grupo: todos los miembros pueden usar el bot (aunque el modo global sea self).\nLos demás grupos no se ven afectados.\nCerrar: ${prefix}selfthisgc`)
      }
    }
  }
}
