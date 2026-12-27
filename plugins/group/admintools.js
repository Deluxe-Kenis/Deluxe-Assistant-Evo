// Herramientas de admin de grupo (portadas de reze). La lógica de slowmode/mutegc/votekick está en lib/group/admintools.js.
//   .slowmode  .mutegc/.unmutegc  .setname  .setdesc  .setppgc  .delppgc  .getppgc  .listadmin
//   .pinchat  .spamtag  .votekick + .vk  .swapadmin (owner)  .kickall (owner)  .siapa  .randomtag  .undi
import mod from '../../lib/group/moderation.js'
import tools from '../../lib/group/admintools.js'
import access from '../../lib/access.js'

const { PRESETS, num, find, isAdmin } = tools
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const shuffle = (a) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]] } return r }
const pick = (a) => a[Math.floor(Math.random() * a.length)]
const OPEN_FOR_MEMBERS = new Set(['getppgc', 'ppgc', 'listadmin', 'adminlist', 'admins', 'tagadmin', 'siapa', 'siapayang', 'randomtag', 'acakmember', 'undi', 'arisan', 'vk'])
const OWNER_ONLY = new Set(['swapadmin', 'tukaradmin', 'kickall', 'removeall'])

const kickAllSession = new Map() // grupo -> { by, expire }

const DESC = {
  slowmode: 'Limitar la velocidad de mensajes de los miembros (#slowmode on 30 / onlycommand 30 / off)',
  mutegc: 'Bloquear comandos del bot: solo admin y owner pueden usarlos',
  unmutegc: 'Desbloquear los comandos del bot',
  setname: 'Cambiar el nombre del grupo',
  setdesc: 'Cambiar la descripción del grupo',
  setppgc: 'Cambiar la foto del grupo (envía/responde una imagen)',
  delppgc: 'Quitar la foto del grupo',
  getppgc: 'Obtener la foto del grupo',
  listadmin: 'Lista y etiqueta de los admins del grupo',
  pinchat: 'Fijar un mensaje (responde al mensaje, horas opcionales)',
  spamtag: 'Etiquetar a un miembro varias veces (#spamtag @user | 5 texto)',
  votekick: 'Iniciar votación para expulsar a un miembro (#votekick @user [votos])',
  vk: 'Votar en la votación de expulsión en curso',
  swapadmin: 'Quitar admin a todos y hacer admin al owner del bot (owner)',
  kickall: 'Expulsar a todos los miembros no admin (owner, requiere confirmación)',
  siapa: 'Elegir un miembro al azar (#siapa quién es el más ...)',
  randomtag: 'Etiquetar a N miembros al azar',
  undi: 'Sorteo de un ganador al azar (#undi [cantidad] [premio])'
}

export default {
  platform: 'whatsapp',
  name: 'slowmode',
  command: ['slowmode', 'slow', 'setslowmode', 'mutegc', 'blockbot', 'lockbot', 'unmutegc', 'unblockbot', 'unlockbot',
    'setname', 'setnamegc', 'setdesc', 'setdeskripsi', 'setppgc', 'setfotogc', 'delppgc', 'hapusppgc', 'getppgc', 'ppgc',
    'listadmin', 'adminlist', 'admins', 'tagadmin', 'pinchat', 'pinmsg', 'spamtag', 'spammention',
    'votekick', 'vkick', 'vk', 'swapadmin', 'tukaradmin', 'kickall', 'removeall', 'siapa', 'siapayang', 'randomtag', 'acakmember', 'undi', 'arisan'],
  multi: true,
  hidden: ['slow', 'setslowmode', 'blockbot', 'lockbot', 'unblockbot', 'unlockbot', 'setnamegc', 'setdeskripsi', 'setfotogc', 'hapusppgc', 'ppgc', 'adminlist', 'admins', 'tagadmin', 'pinmsg', 'spammention', 'vkick', 'tukaradmin', 'removeall', 'siapayang', 'acakmember', 'arisan'],
  category: 'group',
  group: true,
  desc: 'Herramientas de admin de grupo',
  descs: { ...DESC, slow: DESC.slowmode },

  async run({ sock, m, command, args, text, reply, isOwner, prefix, mess }) {
    const ownerOnly = OWNER_ONLY.has(command)
    if (ownerOnly && !isOwner) return reply(mess.owner)

    const open = OPEN_FOR_MEMBERS.has(command)
    let meta, botAdmin
    if (open) {
      meta = await sock.groupMetadata(m.chat).catch(() => null)
      if (!meta) return reply('❌ No se pudieron obtener los datos del grupo.')
      botAdmin = isAdmin(find(meta, [sock.user?.id, sock.user?.lid]))
    } else {
      const check = await mod.requireAdmin(sock, m, isOwner)
      if (check.error) return reply(`❌ ${check.error}`)
      ;({ meta, botAdmin } = check)
    }
    const needBot = () => (botAdmin ? null : reply('❌ El bot primero debe ser admin del grupo.'))
    const botIds = [sock.user?.id, sock.user?.lid]
    const botNums = botIds.filter(Boolean).map(num)
    const sub = String(args[0] || '').toLowerCase()
    const say = (t, mentions = []) => sock.sendMessage(m.chat, { text: t, mentions }, { quoted: m.msg })

    // ── slowmode ──
    if (['slowmode', 'slow', 'setslowmode'].includes(command)) {
      const sm = tools.get(m.chat, 'slowmode', { on: false, delay: 30, mode: 'all' })
      if (!sub || sub === 'status') {
        return reply(`*SLOWMODE*\nEstado: ${sm.on ? `activo (${sm.delay} segundos, modo ${sm.mode})` : 'inactivo'}\n\n${prefix}slowmode on 30 — limita todos los mensajes\n${prefix}slowmode onlycommand 30 — solo comandos del bot\n${prefix}slowmode off\nPresets: ${Object.entries(PRESETS).map(([k, v]) => `${k} (${v}s)`).join(', ')}\nAdmin y owner no se ven afectados.${botAdmin ? '' : '\n\n⚠️ Haz admin al bot, si no slowmode no funciona.'}`)
      }
      if (sub === 'off') { tools.set(m.chat, 'slowmode', { ...sm, on: false }); return reply('✅ Slowmode desactivado.') }
      let mode = 'all'
      let arg = args[1]
      if (sub === 'onlycommand' || sub === 'oc') mode = 'onlycommand'
      else if (PRESETS[sub]) { arg = sub; if (['onlycommand', 'oc'].includes(String(args[1] || '').toLowerCase())) mode = 'onlycommand' }
      else if (/^\d+$/.test(sub)) arg = sub
      else if (sub !== 'on' && sub !== 'set') return reply(`Usa ${prefix}slowmode on 30 o ${prefix}slowmode onlycommand 30`)
      const delay = PRESETS[String(arg || '').toLowerCase()] || parseInt(arg, 10) || 30
      if (delay < 5 || delay > 600) return reply('❌ El retraso debe ser de 5–600 segundos.')
      tools.set(m.chat, 'slowmode', { on: true, delay, mode })
      return reply(`✅ Slowmode activado: ${delay} segundos, modo ${mode === 'all' ? 'todos los mensajes' : 'solo comandos'}.${botAdmin ? '' : '\n\n⚠️ Haz admin al bot, si no slowmode no funciona.'}`)
    }

    // ── mutegc ──
    if (['mutegc', 'blockbot', 'lockbot'].includes(command)) {
      tools.set(m.chat, 'mutegc', true)
      return reply('🔒 Comandos del bot bloqueados: solo los admins del grupo y el owner pueden usar el bot aquí.\nDesbloquea con ' + prefix + 'unmutegc')
    }
    if (['unmutegc', 'unblockbot', 'unlockbot'].includes(command)) {
      tools.set(m.chat, 'mutegc', false)
      return reply('🔓 Comandos del bot desbloqueados para todos los miembros.')
    }

    // ── info del grupo ──
    if (['setname', 'setnamegc'].includes(command)) {
      if (!text) return reply(`Escribe el nuevo nombre del grupo.\nEjemplo: ${prefix}setname Grupo Genial`)
      if (text.length > 100) return reply('❌ El nombre del grupo puede tener como máximo 100 caracteres.')
      const gate = needBot(); if (gate) return gate
      await sock.groupUpdateSubject(m.chat, text)
      return reply(`✅ Nombre del grupo cambiado:\n${meta.subject} → ${text}`)
    }
    if (['setdesc', 'setdeskripsi'].includes(command)) {
      if (!text) return reply(`Escribe la nueva descripción.\nEjemplo: ${prefix}setdesc Prohibido hacer spam`)
      const gate = needBot(); if (gate) return gate
      await sock.groupUpdateDescription(m.chat, text)
      return reply(`✅ Descripción del grupo cambiada (${text.length} caracteres).`)
    }
    if (['setppgc', 'setfotogc'].includes(command)) {
      const src = m.isImage ? m : m.quoted?.type === 'imageMessage' ? m.quoted : null
      if (!src) return reply(`Envía o responde a una imagen con el texto ${prefix}${command}`)
      const gate = needBot(); if (gate) return gate
      try { await sock.updateProfilePicture(m.chat, await src.download()); return reply('✅ Foto del grupo cambiada.') } catch (e) { return reply(`❌ No se pudo cambiar la foto del grupo: ${e.message}`) }
    }
    if (['delppgc', 'hapusppgc'].includes(command)) {
      const gate = needBot(); if (gate) return gate
      try { await sock.removeProfilePicture(m.chat); return reply('✅ Foto del grupo eliminada.') } catch (e) { return reply(`❌ No se pudo eliminar la foto del grupo: ${e.message}`) }
    }
    if (['getppgc', 'ppgc'].includes(command)) {
      let url
      try { url = await sock.profilePictureUrl(m.chat, 'image') } catch {}
      if (!url) return reply('Este grupo aún no tiene foto.')
      return sock.sendMessage(m.chat, { image: { url }, caption: `Foto del grupo *${meta.subject}*` }, { quoted: m.msg })
    }
    if (['listadmin', 'adminlist', 'admins', 'tagadmin'].includes(command)) {
      const admins = meta.participants.filter((p) => p.admin)
      const rows = admins.map((p, i) => `${i + 1}. @${num(p.phoneNumber || p.id)}${p.admin === 'superadmin' ? ' ♕' : ''}`)
      return say(`*ADMINS DE ${meta.subject}* (${admins.length})${text ? `\n${text}` : ''}\n\n${rows.join('\n')}`, admins.map((p) => p.id))
    }

    // ── pin ──
    if (['pinchat', 'pinmsg'].includes(command)) {
      if (!m.quoted?.id) return reply(`Responde al mensaje que quieres fijar.\nEjemplo: ${prefix}pinchat 24 (horas, por defecto 24, máx. 720)`)
      const gate = needBot(); if (gate) return gate
      const hours = Math.min(Math.max(parseInt(args[0], 10) || 24, 1), 720)
      try {
        await sock.sendMessage(m.chat, { pin: { remoteJid: m.chat, fromMe: false, id: m.quoted.id, participant: m.quoted.sender || undefined }, type: 1, time: hours * 3600 })
        return reply(`📌 Mensaje fijado durante ${hours} horas.`)
      } catch (e) { return reply(`❌ No se pudo fijar el mensaje: ${e.message}`) }
    }

    // ── spamtag ──
    if (['spamtag', 'spammention'].includes(command)) {
      const target = (m.contextInfo?.mentionedJid || [])[0] || m.quoted?.sender
      if (!target) return reply(`Etiqueta o responde al objetivo.\nEjemplo: ${prefix}spamtag @user | 5 hola`)
      if (botNums.includes(num(target))) return reply('❌ No se le puede hacer spam al bot.')
      let count = 3
      let msgText = ''
      const body = text.replace(/@\d+/g, '').trim()
      if (body.includes('|')) {
        const after = body.split('|').slice(1).join('|').trim()
        const first = after.split(/\s+/)[0]
        if (first && /^\d+$/.test(first)) { count = Math.min(Math.max(parseInt(first, 10), 1), 10); msgText = after.slice(first.length).trim() }
        else if (first) return reply('❌ La cantidad debe ser un número después de | (máximo 10).')
      } else msgText = body
      for (let i = 0; i < count; i++) {
        await sock.sendMessage(m.chat, { text: `@${num(target)} ${msgText}`.trim(), mentions: [target] })
        if (i < count - 1) await sleep(800)
      }
      return
    }

    // ── votekick ──
    if (['votekick', 'vkick'].includes(command)) {
      const gate = needBot(); if (gate) return gate
      const target = mod.targetsOf(m, args)[0]
      if (!target) return reply(`Etiqueta o responde al objetivo.\nEjemplo: ${prefix}votekick @user 3`)
      const p = find(meta, [target])
      if (!p) return reply('❌ El objetivo no está en este grupo.')
      const pids = [p.id, p.lid, p.phoneNumber].filter(Boolean)
      if (isAdmin(p) || access.isOwner(pids) || pids.some((x) => botNums.includes(num(x)))) return reply('❌ No se puede votar para expulsar a un admin, al owner ni al bot.')
      const threshold = Math.max(2, parseInt(args.find((a) => /^\d{1,2}$/.test(a)), 10) || 3)
      tools.votes.set(m.chat, { target: p.id, targetNums: pids.map(num), threshold, voters: new Set(), expire: Date.now() + tools.VOTE_TTL })
      return say(`🗳️ *VOTACIÓN DE EXPULSIÓN* @${num(p.phoneNumber || p.id)}\nSe necesitan *${threshold}* votos. Escribe *${prefix}vk* para aceptar (válido por 10 minutos).`, [p.id])
    }
    if (command === 'vk') {
      const v = tools.getVote(m.chat)
      if (!v) return reply(`No hay ninguna votación de expulsión en curso. Un admin puede iniciarla con ${prefix}votekick @user`)
      const me = num(m.sender)
      if (v.targetNums.includes(me)) return reply('❌ El objetivo no puede votar.')
      if (v.voters.has(me)) return reply('Ya has votado.')
      v.voters.add(me)
      if (v.voters.size < v.threshold) return reply(`✅ Voto registrado: ${v.voters.size}/${v.threshold}`)
      tools.votes.delete(m.chat)
      if (!botAdmin) return reply(`Hay suficientes votos (${v.threshold}), pero el bot no es admin, así que no puede expulsar.`)
      try {
        await sock.groupParticipantsUpdate(m.chat, [v.target], 'remove')
        return say(`🚪 @${num(v.target)} expulsado por votación (${v.threshold} votos).`, [v.target])
      } catch (e) { return reply(`❌ No se pudo expulsar: ${e.message}`) }
    }

    // ── swapadmin (owner) ──
    if (['swapadmin', 'tukaradmin'].includes(command)) {
      const gate = needBot(); if (gate) return gate
      const owners = meta.participants.filter((p) => access.isOwner([p.id, p.lid, p.phoneNumber].filter(Boolean)))
      if (!owners.length) return reply('❌ No hay owner del bot en este grupo, swapadmin cancelado.')
      const ownerIds = new Set(owners.map((p) => p.id))
      const protectedNums = new Set([...botNums, num(meta.owner), num(meta.ownerPn)].filter(Boolean))
      const toDemote = meta.participants.filter((p) => isAdmin(p) && p.admin !== 'superadmin' && !ownerIds.has(p.id) && !idsOfNums(p).some((x) => protectedNums.has(x))).map((p) => p.id)
      const toPromote = owners.filter((p) => !isAdmin(p)).map((p) => p.id)
      if (toDemote.length) await sock.groupParticipantsUpdate(m.chat, toDemote, 'demote').catch((e) => console.error('[swapadmin]', e.message))
      if (toPromote.length) await sock.groupParticipantsUpdate(m.chat, toPromote, 'promote').catch((e) => console.error('[swapadmin]', e.message))
      return say(`✅ *INTERCAMBIO DE ADMINS*\nRebajados: ${toDemote.length ? toDemote.map((j) => '@' + num(j)).join(', ') : '-'}\nOwners ahora admin: ${owners.map((p) => '@' + num(p.id)).join(', ')}\n\nEl creador del grupo y el bot no son rebajados.`, [...toDemote, ...owners.map((p) => p.id)])
    }

    // ── kickall (owner, dos pasos) ──
    if (['kickall', 'removeall'].includes(command)) {
      const gate = needBot(); if (gate) return gate
      const now = Date.now()
      const ses = kickAllSession.get(m.chat)
      if (sub === 'batal' || sub === 'cancel') { kickAllSession.delete(m.chat); return reply('✅ Kickall cancelado.') }
      if (sub !== 'confirm' && sub !== 'ya') {
        kickAllSession.set(m.chat, { by: num(m.sender), expire: now + 60e3 })
        return reply(`⚠️ *KICKALL*\nSe expulsará a todos los miembros no admin.\nEscribe *${prefix}kickall confirm* en 60 segundos para continuar, o *${prefix}kickall batal*.`)
      }
      if (!ses || ses.expire < now) { kickAllSession.delete(m.chat); return reply(`La sesión no existe o caducó. Empieza de nuevo con ${prefix}kickall`) }
      if (ses.by !== num(m.sender)) return reply('❌ La confirmación debe ser de quien lo inició.')
      kickAllSession.delete(m.chat)
      const targets = meta.participants.filter((p) => !p.admin && !idsOfNums(p).some((x) => botNums.includes(x))).map((p) => p.id)
      if (!targets.length) return reply('No hay miembros no admin para expulsar.')
      await reply(`⏳ Expulsando a ${targets.length} miembros...`)
      let ok = 0
      for (let i = 0; i < targets.length; i += 30) {
        const batch = targets.slice(i, i + 30)
        const res = await sock.groupParticipantsUpdate(m.chat, batch, 'remove').catch(() => [])
        ok += res.filter((r) => String(r.status) === '200').length
        if (i + 30 < targets.length) await sleep(1500)
      }
      return reply(`✅ Terminado: ${ok}/${targets.length} miembros expulsados.`)
    }

    // ── diversión ──
    const members = meta.participants.map((p) => p.id).filter((j) => !botNums.includes(num(j)))
    if (['siapa', 'siapayang'].includes(command)) {
      if (!text) return reply(`Ejemplo: ${prefix}siapa quién es el que llega más tarde?`)
      const j = pick(members)
      return say(`🎯 *¿QUIÉN ES EL MÁS...?*\n\n❓ ${text.replace(/^yang\s+/i, '')}\n\n${pick(['Según la bola de cristal del bot,', 'Después de calcularlo bien,', 'Sin lugar a dudas,'])} la respuesta es @${num(j)}\n_Es broma, ¡no te lo tomes mal!_`, [j])
    }
    if (['randomtag', 'acakmember'].includes(command)) {
      const n = Math.max(1, Math.min(15, parseInt(args[0], 10) || 3))
      const sel = shuffle(members).slice(0, n)
      return say(`🎲 *${sel.length} MIEMBROS ELEGIDOS*\n\n${sel.map((j, i) => `${i + 1}. @${num(j)}`).join('\n')}`, sel)
    }
    if (['undi', 'arisan'].includes(command)) {
      const rest = args.slice()
      let n = 1
      if (/^\d+$/.test(rest[0] || '')) n = Math.min(Math.max(Number(rest.shift()), 1), 10)
      const prize = rest.join(' ').trim()
      if (!members.length) return reply('No hay miembros para el sorteo.')
      const winners = shuffle(members).slice(0, n)
      return say(`✨ *RESULTADO DEL SORTEO*${prize ? `\nPremio: *${prize}*` : ''}\n\n${winners.map((w, i) => `${i + 1}. @${num(w)}`).join('\n')}\n\n_De ${members.length} miembros_`, winners)
    }
  }
}

function idsOfNums(p) { return [p?.id, p?.lid, p?.jid, p?.phoneNumber].filter(Boolean).map(num) }
