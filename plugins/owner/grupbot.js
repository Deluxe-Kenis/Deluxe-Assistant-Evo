// Lista blanca de grupos. Si está ON: solo se atienden los grupos de la lista, y todos los miembros de esos grupos pueden
// usar el bot aunque esté en modo self. Los demás grupos se ignoran (el owner sigue pudiendo). Se comprueba en handler.js.
//   #grupbot on|off   #grupbot add [id|enlace]   #grupbot del [id|enlace|nº]   #grupbot list
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import config from '../../lib/config.js'

const FILE = path.join(__dirname, '..', '..', 'database', 'grupbot.json')
const GROUP_LINK = /chat\.whatsapp\.com\/([0-9A-Za-z]+)/i
const GROUP_JID = /^[\d-]+@g\.us$/

const read = () => { try { const o = JSON.parse(fs.readFileSync(FILE, 'utf8')); return o && typeof o === 'object' ? o : {} } catch { return {} } }
const write = (o) => { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(o, null, 2)) }

const isOn = () => config.get('grupbot') === true
const isAllowed = (jid) => !!read()[jid]
const list = () => Object.entries(read()).map(([jid, v]) => ({ jid, ...v })).sort((a, b) => (a.at || 0) - (b.at || 0))

async function resolveGroup(sock, tok) {
  if (GROUP_JID.test(tok)) {
    const meta = await sock.groupMetadata(tok).catch(() => null)
    return { jid: tok, name: meta?.subject || '' }
  }
  const code = tok.match(GROUP_LINK)?.[1]
  if (!code) return null
  const info = await sock.groupGetInviteInfo(code)
  return { jid: info.id, name: info.subject || '' }
}

export default {
  platform: 'whatsapp',
  name: 'grupbot',
  category: 'owner',
  owner: true,
  desc: 'Lista blanca de grupos que pueden usar el bot',
  isOn,
  isAllowed,

  async run({ sock, m, text, prefix: p, reply }) {
    const args = String(text || '').trim().split(/\s+/).filter(Boolean)
    const sub = (args[0] || '').toLowerCase()
    const rest = args.slice(1)
    const items = list()
    const status = () => `Estado: ${isOn() ? '✅ ON' : '❌ OFF'}\nGrupos registrados: *${items.length}*`

    try {
      if (!sub) {
        return reply(
          `*▢ GRUPBOT (LISTA BLANCA DE GRUPOS)*\n${status()}\n\n${p}grupbot on / off\n${p}grupbot add [id|enlace]  (vacío = este grupo)\n` +
          `${p}grupbot del [id|enlace|nº]\n${p}grupbot list\n\nSi está ON: solo se atienden los grupos de la lista, y todos sus miembros pueden usar el bot aunque esté en modo self. Los demás grupos se ignoran (el owner sigue pudiendo).`
        )
      }

      if (/^(on|aktif|1|true|off|mati|nonaktif|0|false)$/.test(sub)) {
        const on = /^(on|aktif|1|true)$/.test(sub)
        if (isOn() === on) return reply(`･ﾟ✦ grupbot ya está ${on ? 'activo' : 'inactivo'}.`)
        config.set('grupbot', on)
        return reply(
          `･ﾟ✦ grupbot ${on ? 'activado' : 'desactivado'}.` +
          (on ? `\n⚠️ Ahora el bot solo atiende los grupos de la lista (${items.length} grupos). Añade grupos con ${p}grupbot add dentro del grupo deseado.` : '\nEl bot vuelve a seguir el modo self / public normal.')
        )
      }

      if (sub === 'list' || sub === 'daftar') {
        if (!items.length) return reply(`･ﾟ✦ Aún no hay grupos en la lista.\n${status()}\n\nAñade con ${p}grupbot add dentro del grupo deseado.`)
        return reply(`*▢ LISTA DE GRUPBOT*\n${status()}\n\n` + items.map((g, i) => `${i + 1}. *${g.name || '(sin nombre)'}*\n   ${g.jid}`).join('\n') + `\n\nEliminar: ${p}grupbot del <nº>`)
      }

      if (sub === 'add' || sub === 'tambah') {
        let target
        if (rest[0]) target = await resolveGroup(sock, rest[0]).catch(() => null)
        else if (m.isGroup) target = { jid: m.chat, name: (await sock.groupMetadata(m.chat).catch(() => null))?.subject || '' }
        else return reply(`Úsalo dentro de un grupo, o incluye el id / enlace del grupo.\nEjemplo: ${p}grupbot add https://chat.whatsapp.com/xxxx`)
        if (!target || !GROUP_JID.test(target.jid)) return reply('Grupo no encontrado. Asegúrate de que el id (xxx@g.us) o el enlace sea correcto.')
        if (isAllowed(target.jid)) return reply(`El grupo${target.name ? ` *${target.name}*` : ''} ya está en la lista.\n${target.jid}`)
        const db = read(); db[target.jid] = { name: target.name, at: Date.now(), by: m.sender }; write(db)
        return reply(`✅ Grupo${target.name ? ` *${target.name}*` : ''} añadido a la lista.\n${target.jid}\n\n` + (isOn() ? 'Todos los miembros de este grupo ya pueden usar el bot.' : `La función sigue OFF. Actívala con ${p}grupbot on`))
      }

      if (['del', 'delete', 'hapus', 'remove'].includes(sub)) {
        let jid = null
        if (rest[0]) {
          jid = /^\d{1,3}$/.test(rest[0]) ? items[Number(rest[0]) - 1]?.jid : (await resolveGroup(sock, rest[0]).catch(() => null))?.jid
          if (!jid) return reply(`Grupo no encontrado. Mira el número con ${p}grupbot list`)
        } else if (m.isGroup) jid = m.chat
        else return reply(`Úsalo dentro de un grupo, o incluye el número / id / enlace del grupo.\nEjemplo: ${p}grupbot del 1`)
        if (!isAllowed(jid)) return reply('Ese grupo no está en la lista.')
        const db = read(); delete db[jid]; write(db)
        return reply(`🗑 Grupo eliminado de la lista.\n${jid}`)
      }

      return reply(`Comando no reconocido. Escribe ${p}grupbot para ver la ayuda.`)
    } catch (e) {
      return reply(`[ ! ] ${e?.message || e}`)
    }
  }
}
