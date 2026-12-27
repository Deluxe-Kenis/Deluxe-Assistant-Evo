// Elimina mensajes de otras personas en grupos sin ser admin (ghost delete). Responde al mensaje objetivo y envía #dmsg
// Hay un límite de ráfaga por grupo, y el mensaje del comando también se elimina.
// Opciones (database/config.json o settings.js): dmsg: { ghostDelay: 100, ghostBurst: 10, ghostBurstWindow: 10000 }
import gd from '../../lib/ghostdel.js'
import config from '../../lib/config.js'

export default {
  platform: 'whatsapp',
  name: 'dmsg',
  alias: ['deletefake', 'delmsg'],
  category: 'owner',
  owner: true,
  group: true,
  desc: 'Eliminar mensajes de otros en grupos sin ser admin (responde al mensaje)',

  async run({ sock, m, reply }) {
    const targetId = m.quoted?.id
    const cmdId = m.key?.id
    if (!targetId) return reply('✗ Responde al mensaje que quieres eliminar.')
    if (!cmdId) return reply('✗ No se encontró el ID del mensaje del comando; proceso cancelado.')
    if (targetId === cmdId) return reply('✗ El mensaje objetivo no puede ser el mismo que el del comando.')

    const o = gd.opts({ dmsg: config.get('dmsg') })
    if (gd.limited(m.chat, o)) return reply(`✗ Ghost delete está limitado (${o.ghostBurst}x cada ${o.ghostBurstWindow / 1000} segundos). El mensaje objetivo no se eliminó.`)

    try {
      await gd.ghostDelete(sock, m.chat, targetId, { dmsg: config.get('dmsg') })
      gd.mark(m.chat, o)
    } catch (err) {
      console.log('[dmsg:target]', err)
      return reply(`✗ No se pudo eliminar el mensaje objetivo: ${err?.message || err}`)
    }
    // el mensaje del comando también se elimina (si falla aquí no cuenta como error)
    try { await gd.ghostDelete(sock, m.chat, cmdId, { dmsg: config.get('dmsg') }) } catch (err) { console.log('[dmsg:command]', err?.message || err) }
  }
}
