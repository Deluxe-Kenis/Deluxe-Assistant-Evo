// Horario automático para abrir/cerrar el grupo (port de Haimiya MD).
//   .setclosetime 22:00 [| mensaje]   .setopentime 05:00 [| mensaje]   .cekjadwal   .resetjadwal
import mod from '../../lib/group/moderation.js'
import ex from '../../lib/group/extras.js'

const HM = /^([01]\d|2[0-3]):[0-5]\d$/

export default {
  platform: 'whatsapp',
  name: 'setclosetime',
  alias: ['setopentime', 'cekjadwal', 'resetjadwal'],
  category: 'group',
  group: true,
  desc: 'Horario para cerrar/abrir el grupo automáticamente (#setclosetime 22:00, #setopentime 05:00, #cekjadwal, #resetjadwal)',
  init() { ex.startScheduler() },

  async run({ sock, m, command, text, reply, isOwner, prefix }) {
    if (command === 'cekjadwal') {
      const j = ex.jadwalOf(m.chat) || {}
      const meta = await sock.groupMetadata(m.chat).catch(() => null)
      return reply(`╭─❏ *Horario del grupo*\n│▣ Cerrar : ${j.closeTime || '❌ Sin configurar'}\n│▣ Abrir  : ${j.openTime || '❌ Sin configurar'}\n│▣ Estado : ${meta?.announce ? '🔒 CERRADO' : '🔓 ABIERTO'}\n╰──────────❏`)
    }
    const check = await mod.requireAdmin(sock, m, isOwner)
    if (check.error) return reply(`❌ ${check.error}`)
    if (command === 'resetjadwal') return reply(ex.resetJadwal(m.chat) ? '✅ Horario del grupo restablecido.' : '❌ Este grupo no tiene horario configurado.')
    if (!check.botAdmin) return reply('❌ El bot debe ser admin para poder abrir/cerrar el grupo.')

    const [jam, ...rest] = String(text || '').split('|')
    const hm = (jam || '').trim()
    if (!hm) return reply(`Ejemplo: ${prefix}${command} ${command === 'setopentime' ? '05:00' : '22:00'}\nMensaje personalizado (opcional): ${prefix}${command} 22:00 | Hora de descansar`)
    if (!HM.test(hm)) return reply('❌ Formato de hora incorrecto. Usa HH:MM, por ejemplo 05:00 (WIB).')
    const msg = rest.join('|').trim()
    const open = command === 'setopentime'
    ex.setJadwal(m.chat, { [open ? 'openTime' : 'closeTime']: hm, ...(msg ? { [open ? 'openMessage' : 'closeMessage']: msg } : {}), [open ? 'lastOpen' : 'lastClose']: null })
    return reply(`✅ ${open ? 'Apertura' : 'Cierre'} automática del grupo programada a las ${hm} WIB todos los días.`)
  }
}
