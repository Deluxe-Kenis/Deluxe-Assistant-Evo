// #addowner / #delowner / #listowner / #addprem / #delprem / #listprem / #cekprem
// Objetivo: responder a un mensaje, @etiqueta o número (62xxx). Premium: añadir duración, p. ej. #addprem 62812xxx 30d
import access from '../../lib/access.js'
import _m150 from '../../lib/util.js'
const { digits } = _m150

const OWNER_CMDS = ['addowner', 'delowner', 'listowner']
const PREM_CMDS = ['addprem', 'delprem', 'listprem']

export default {
  name: 'addowner',
  alias: [...OWNER_CMDS.slice(1), ...PREM_CMDS, 'cekprem', 'premlist', 'ownerlist'],
  category: 'owner',
  desc: 'Gestionar owner y premium (addowner, delowner, addprem, delprem, listprem, cekprem)',

  async run({ sock, m, command, args, reply, prefix, isOwner }) {
    const tg = sock.platform === 'telegram'
    const who = (n) => (tg ? `ID ${n}` : `wa.me/${n}`)
    // #cekprem está disponible para todos
    if (command === 'cekprem') {
      const ids = [m.sender, ...m.altIds]
      if (access.isOwner(ids)) return reply('👑 Eres *owner* (acceso total, sin límites).')
      const info = access.premiumExpiry(ids)
      if (info && access.isPremium(ids)) return reply(`💎 Eres *premium*\nVálido hasta: ${access.fmtExpiry(info.exp)}`)
      return reply('No eres premium.')
    }
    if (!isOwner) return reply(global.mess?.owner || 'Esta función es solo para owner.')

    if (command === 'listowner' || command === 'ownerlist') {
      const base = access.baseOwners(), extra = access.read().owners.map(digits)
      const line = (n, tag) => `• ${who(n)}${tag}`
      return reply(`👑 *LISTA DE OWNERS*\n\n${base.map((n) => line(n, ' (settings)')).join('\n') || '-'}\n${extra.map((n) => line(n, '')).join('\n')}`.trim())
    }
    if (command === 'listprem' || command === 'premlist') {
      const list = access.listPremium()
      if (!list.length) return reply('Aún no hay usuarios premium.')
      return reply(`💎 *LISTA PREMIUM* (${list.length})\n\n${list.map(([n, e], i) => `${i + 1}. ${who(n)}\n   ⏳ ${access.fmtExpiry(e)}`).join('\n')}`)
    }

    const t = await access.resolveTarget(sock, m, args)
    if (!t) {
      const ex = command === 'addprem' ? `${prefix}addprem 62812xxxx 30d` : `${prefix}${command} 62812xxxx`
      return reply(`Responde al mensaje de la persona, @etiquétala o escribe su número/ID.\nEjemplo: ${ex}${command === 'addprem' ? '\nDuración: 12j (horas), 7d (días), 2w (semanas), 1b (meses), 1y (años). Vacío = permanente.' : ''}`)
    }
    const { num } = t
    if (t.lid) return reply('No se pudo leer el número/ID de la etiqueta. Responde a su mensaje o escríbelo directamente, p. ej. ' + `${prefix}${command} 62812xxxx`)

    switch (command) {
      case 'addowner':
        return reply(access.addOwner(num) ? `✅ ${who(num)} ahora es *owner*.` : `${who(num)} ya es owner.`)
      case 'delowner':
        if (access.baseOwners().includes(num)) return reply('El owner principal de settings.js no se puede quitar por chat. Cámbialo en settings.js / #set owner.')
        return reply(access.delOwner(num) ? `✅ ${who(num)} eliminado de owners.` : 'Ese número no es owner adicional.')
      case 'addprem': {
        const dur = t.rest.join(' ').trim()
        let ms = 0
        if (dur && !/^(perm|permanen|forever|selamanya)$/i.test(dur)) {
          ms = access.parseDuration(dur)
          if (!ms) return reply('Duración no válida. Ejemplo: 12j, 7d, 2w, 1b, 1y, o vacío para permanente.')
        }
        const exp = access.addPremium(num, ms)
        return reply(`💎 ${who(num)} ahora es *premium*\nVálido: ${access.fmtExpiry(exp)}`)
      }
      case 'delprem':
        return reply(access.delPremium(num) ? `✅ Premium de ${who(num)} revocado.` : 'Ese número no es premium.')
    }
  }
}
