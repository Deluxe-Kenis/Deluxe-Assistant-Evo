// .jaga (resumen) | .antifoto on/off etc | .warn .unwarn .listwarn | .blacklist .unblacklist .listblacklist
import mod from '../../lib/group/moderation.js'
import shield from '../../lib/group/shield.js'
import access from '../../lib/access.js'

const TOGGLES = Object.keys(shield.FEATURES)
const PRESET = ['antivirtex', 'antitagall', 'antipromosi', 'antikudeta']
const WARN_LIMIT = 3
const FEATURE_ES = {
  antifoto: 'Borrar fotos',
  antivideo: 'Borrar videos',
  antiaudio: 'Borrar audio / notas de voz',
  antistiker: 'Borrar stickers',
  antidokumen: 'Borrar documentos',
  antivirtex: 'Borrar textos bomba / virtex',
  antitagall: 'Borrar menciones masivas / hidetag',
  antipromosi: 'Borrar enlaces y reenvíos de canales',
  antikudeta: 'Degradar al admin que quita admin a otros'
}

export default {
  platform: 'whatsapp',
  name: 'jaga',
  command: ['jaga', ...TOGGLES, 'warn', 'unwarn', 'listwarn', 'blacklist', 'unblacklist', 'listblacklist'],
  multi: true,
  category: 'group',
  group: true,
  desc: 'Guardián del grupo',
  descs: {
    jaga: 'Estado del guardián (#jaga on = paquete básico)',
    ...Object.fromEntries(TOGGLES.map((k) => [k, (FEATURE_ES[k] || shield.FEATURES[k]) + ' (on/off)'])),
    warn: `Advertencias, ${WARN_LIMIT}x = expulsión`,
    unwarn: 'Quitar advertencia',
    listwarn: 'Lista de advertencias',
    blacklist: 'Expulsar y rechazar si vuelve a entrar',
    unblacklist: 'Quitar de la lista negra',
    listblacklist: 'Lista negra'
  },
  init(sock) { shield.attach(sock) },

  async run({ sock, m, command, args, text, reply, isOwner, prefix }) {
    const check = await mod.requireAdmin(sock, m, isOwner)
    if (check.error) return reply(`❌ ${check.error}`)
    const { meta, botAdmin } = check
    const note = botAdmin ? '' : '\n\n⚠️ Haz admin al bot, si no el guardián no funciona.'
    const sub = String(args[0] || '').toLowerCase()

    if (command === 'jaga') {
      if (sub === 'on' || sub === 'off') shield.set(m.chat, Object.fromEntries((sub === 'on' ? PRESET : TOGGLES).map((k) => [k, sub === 'on'])))
      const cfg = shield.get(m.chat)
      const rows = TOGGLES.map((k) => `${cfg[k] ? '🟢' : '⚪'} ${prefix}${k} — ${FEATURE_ES[k] || shield.FEATURES[k]}`)
      return reply(`*GUARDIÁN DEL GRUPO*\n\n${rows.join('\n')}\n\n${prefix}jaga on = activar ${PRESET.join(', ')}\n${prefix}jaga off = desactivar todo lo anterior\nOtros: ${prefix}antilinkgc ${prefix}antilinkch ${prefix}antilinkall ${prefix}antispam ${prefix}antitoxic ${prefix}antiswgc ${prefix}mute${note}`)
    }
    if (TOGGLES.includes(command)) {
      if (sub !== 'on' && sub !== 'off') return reply(`${FEATURE_ES[command] || shield.FEATURES[command]}: ${shield.get(m.chat)[command] ? 'activado' : 'desactivado'}\nUsa ${prefix}${command} on/off`)
      shield.set(m.chat, { [command]: sub === 'on' })
      return reply(`✅ ${command} ${sub === 'on' ? 'activado' : 'desactivado'}.${note}`)
    }

    const warns = { ...mod.getRaw(m.chat, 'warns', {}) }
    const blacklist = mod.getRaw(m.chat, 'blacklist', [])
    const list = (title, rows, mentions) => sock.sendMessage(m.chat, { text: `*${title}*\n\n${rows.join('\n') || 'Vacío.'}`, mentions }, { quoted: m.msg })
    if (command === 'listwarn') return list('ADVERTENCIAS', Object.entries(warns).map(([n, c]) => `@${n}: ${c}/${WARN_LIMIT}`), Object.keys(warns).map((n) => n + '@s.whatsapp.net'))
    if (command === 'listblacklist') return list('LISTA NEGRA', blacklist.map((n) => '@' + n), blacklist.map((n) => n + '@s.whatsapp.net'))

    const target = mod.targetsOf(m, args)[0]
    if (!target) return reply(`Etiqueta, responde o escribe el número.\nEjemplo: ${prefix}${command} @user`)
    const wanted = mod.num(target)
    const p = (meta.participants || []).find((x) => [x.id, x.lid, x.phoneNumber].filter(Boolean).map(mod.num).includes(wanted))
    const jid = p?.id || target
    // guarda el número de teléfono si se conoce, para que siga coincidiendo cuando vuelva a entrar
    const key = mod.num(p?.phoneNumber || jid)
    const keys = [...new Set([key, mod.num(jid), wanted])]
    const say = (t) => sock.sendMessage(m.chat, { text: t, mentions: [jid] }, { quoted: m.msg })

    if (command === 'unwarn') { keys.forEach((k) => delete warns[k]); mod.setRaw(m.chat, 'warns', warns); { const wl = { ...mod.getRaw(m.chat, 'warnlog', {}) }; keys.forEach((k) => delete wl[k]); mod.setRaw(m.chat, 'warnlog', wl) } return say(`✅ Advertencia de @${mod.num(jid)} eliminada.`) }
    if (command === 'unblacklist') { mod.setRaw(m.chat, 'blacklist', blacklist.filter((n) => !keys.includes(n))); return say(`✅ @${mod.num(jid)} eliminado de la lista negra.`) }

    const protectedIds = [jid, p?.lid, p?.phoneNumber].filter(Boolean)
    const botNums = [sock.user?.id, sock.user?.lid].filter(Boolean).map(mod.num)
    if (p?.admin || access.isOwner(protectedIds) || protectedIds.some((x) => botNums.includes(mod.num(x)))) return say('❌ No se puede: admins, owners y el bot están protegidos.')
    const kick = async () => !!p && botAdmin && sock.groupParticipantsUpdate(m.chat, [jid], 'remove').then(() => true).catch(() => false)

    if (command === 'blacklist') {
      mod.setRaw(m.chat, 'blacklist', [...new Set([...blacklist, ...keys])])
      const out = await kick()
      return say(`⛔ @${mod.num(jid)} en lista negra.${out ? ' Ya expulsado.' : ''}${note}`)
    }
    const count = (warns[key] || 0) + 1
    const reasonTxt = text.replace(/@?\d{5,}/g, '').trim()
    const wlog = { ...mod.getRaw(m.chat, 'warnlog', {}) }
    wlog[key] = [...(wlog[key] || []), { reason: reasonTxt, name: m.pushName || 'Admin', time: Date.now() }].slice(-10)
    if (count >= WARN_LIMIT && await kick()) { delete warns[key]; delete wlog[key]; mod.setRaw(m.chat, 'warns', warns); mod.setRaw(m.chat, 'warnlog', wlog); return say(`🚫 @${mod.num(jid)} expulsado tras ${WARN_LIMIT} advertencias.`) }
    warns[key] = count
    mod.setRaw(m.chat, 'warns', warns)
    mod.setRaw(m.chat, 'warnlog', wlog)
    return say(`⚠️ Advertencia para @${mod.num(jid)}: ${count}/${WARN_LIMIT}.${text.replace(/@?\d{5,}/g, '').trim() ? `\nMotivo: ${text.replace(/@?\d{5,}/g, '').trim()}` : ''}${note}`)
  }
}
