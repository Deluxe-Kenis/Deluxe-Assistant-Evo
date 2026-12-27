// Comandos básicos del owner: restart, join, leave, block, unblock, setbio
import _m158 from '../../lib/util.js'
const { digits } = _m158
import access from '../../lib/access.js'

const LINK = /chat\.whatsapp\.com\/([0-9A-Za-z]{20,24})/i

export default {
  name: 'restart',
  alias: ['join', 'leave', 'keluar', 'block', 'unblock', 'setbio'],
  category: 'owner',
  owner: true,
  platform: 'whatsapp',
  desc: 'Básicos del owner: restart, join, leave, block, unblock, setbio',

  async run({ sock, m, command, args, text, reply, prefix, isGroup }) {
    switch (command) {
      case 'restart': {
        await reply('♻️ Reiniciando... (necesita panel/pm2 con auto-reinicio para que el bot vuelva a levantarse)')
        setTimeout(() => process.exit(0), 1500)
        return
      }
      case 'join': {
        const mt = (text || m.quoted?.text || '').match(LINK)
        if (!mt) return reply(`Ejemplo: ${prefix}join https://chat.whatsapp.com/xxxxxxxx`)
        try {
          const id = await sock.groupAcceptInvite(mt[1])
          return reply(`✅ Se unió correctamente${id ? ': ' + id : ''}`)
        } catch (e) { return reply('No se pudo unir: ' + (e.message || e)) }
      }
      case 'leave': case 'keluar': {
        if (!isGroup) return reply('Este comando solo funciona dentro de un grupo.')
        await reply('👋 El bot sale de este grupo.')
        return sock.groupLeave(m.chat)
      }
      case 'block': case 'unblock': {
        const t = await access.resolveTarget(sock, m, args)
        const jid = t ? `${t.num}@s.whatsapp.net` : (!isGroup ? m.chat : null)
        if (!jid) return reply(`Responde / etiqueta / escribe un número. Ejemplo: ${prefix}${command} 62812xxxx`)
        if (access.isOwner([jid]) && command === 'block') return reply('No se puede bloquear al owner.')
        await sock.updateBlockStatus(jid, command)
        return reply(`✅ ${command === 'block' ? 'Bloqueado' : 'Desbloqueado'}: wa.me/${digits(jid)}`)
      }
      case 'setbio': {
        if (!text) return reply(`Ejemplo: ${prefix}setbio Bot activo 24 horas`)
        await sock.updateProfileStatus(text)
        return reply('✅ Bio del bot cambiada.')
      }
    }
  }
}
