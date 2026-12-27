// Comandos básicos de administración de grupo (de Haimiya MD, reescritos con los helpers de reze-md).
import mod from '../../lib/group/moderation.js'
import access from '../../lib/access.js'

const MEMBER = { kick: 'remove', add: 'add', promote: 'promote', demote: 'demote' }
const DONE = { kick: 'expulsado', add: 'añadido', promote: 'ahora es admin', demote: 'ya no es admin' }

// número escrito: "+62 812-3456-789" o "0812..." -> 62812...
function typedNumber(text) {
  let d = String(text).replace(/\D/g, '')
  if (d.startsWith('0')) d = '62' + d.slice(1)
  return d.length >= 8 && d.length <= 16 ? d + '@s.whatsapp.net' : null
}

const idsOf = (p) => [p.id, p.lid, p.jid, p.phoneNumber].filter(Boolean).map(mod.num)
const find = (meta, jid) => (meta.participants || []).find((p) => idsOf(p).includes(mod.num(jid)))

export default {
  platform: 'whatsapp',
  name: 'kick',
  command: ['kick', 'add', 'promote', 'demote', 'open', 'close', 'linkgc', 'resetlinkgc', 'tagall'],
  multi: true,
  category: 'group',
  group: true,
  desc: 'Admin de grupo',
  descs: {
    kick: 'Expulsar miembro (@tag / responder / número)',
    add: 'Añadir miembro (#add 628xx)',
    promote: 'Hacer admin',
    demote: 'Quitar admin',
    open: 'Abrir grupo (todos pueden escribir)',
    close: 'Cerrar grupo (solo admin)',
    linkgc: 'Obtener enlace del grupo',
    resetlinkgc: 'Restablecer enlace del grupo (owner)',
    tagall: 'Etiquetar a todos los miembros (#tagall <mensaje>)'
  },

  async run({ sock, m, command, text, reply, isOwner, prefix, mess }) {
    if (command === 'resetlinkgc' && !isOwner) return reply(mess.owner)
    const check = await mod.requireAdmin(sock, m, isOwner)
    if (check.error) return reply(`❌ ${check.error}`)
    const { meta, botAdmin } = check

    if (command === 'tagall') {
      const ids = meta.participants.map((p) => p.id)
      const list = ids.map((j) => `@${j.split('@')[0]}`).join('\n')
      return sock.sendMessage(m.chat, { text: `${text.trim() || 'Etiquetar a todos los miembros'}\n\n${list}`, mentions: ids }, { quoted: m.msg })
    }

    if (!botAdmin) return reply('❌ El bot primero debe ser admin del grupo.')

    if (command === 'open' || command === 'close') {
      await sock.groupSettingUpdate(m.chat, command === 'open' ? 'not_announcement' : 'announcement')
      return reply(command === 'open' ? '🔓 Grupo abierto.' : '🔒 Grupo cerrado.')
    }
    if (command === 'linkgc') return reply(`https://chat.whatsapp.com/${await sock.groupInviteCode(m.chat)}`)
    if (command === 'resetlinkgc') {
      await sock.groupRevokeInvite(m.chat)
      return reply('✅ Enlace del grupo restablecido.')
    }

    // kick / add / promote / demote
    let targets = m.contextInfo?.mentionedJid || []
    if (!targets.length && m.quoted?.sender) targets = [m.quoted.sender]
    if (!targets.length) targets = text.split(/[,\n]/).map(typedNumber).filter(Boolean)
    if (!targets.length) return reply(`Etiqueta, responde o escribe el número.\nEjemplo: ${prefix}${command} ${command === 'add' ? '628xxxx' : '@user'}`)

    const botIds = [sock.user?.id, sock.user?.lid].filter(Boolean).map(mod.num)
    for (const target of [...new Set(targets)]) {
      const p = find(meta, target)
      const jid = p?.id || target
      const tag = `@${mod.num(jid)}`
      const say = (t) => sock.sendMessage(m.chat, { text: t, mentions: [jid] }, { quoted: m.msg })

      if (command === 'add' && p) { await say(`${tag} ya está en el grupo.`); continue }
      if (command !== 'add' && !p) { await say(`${tag} no está en el grupo.`); continue }
      if (command === 'kick' || command === 'demote') {
        const ids = [jid, ...(p ? [p.lid, p.phoneNumber] : [])].filter(Boolean)
        if (ids.some((x) => botIds.includes(mod.num(x)))) { await say('❌ Ese es el número del propio bot.'); continue }
        if (access.isOwner(ids) || p?.admin === 'superadmin') { await say(`❌ ${tag} es owner del bot / creador del grupo, no se puede.`); continue }
      }

      try {
        const [res] = (await sock.groupParticipantsUpdate(m.chat, [jid], MEMBER[command])) || []
        const status = String(res?.status || '200')
        if (status === '200') await say(`✅ ${tag} ${DONE[command]}.`)
        else if (command === 'add' && status === '403') await say(`❌ ${tag} limita las invitaciones al grupo. Envía el enlace del grupo (${prefix}linkgc).`)
        else await say(`❌ Falló para ${tag} (código ${status}).`)
      } catch (e) {
        await say(`❌ Falló para ${tag}: ${e.message}`)
      }
    }
  }
}
