// .autosticker on|off (admin del grupo) — las fotos/videos (máx. 10 s) enviados al grupo se convierten automáticamente en sticker. Hook en handler.js.
import auto from '../../lib/group/autosticker.js'
import mod from '../../lib/group/moderation.js'

export default {
  platform: 'whatsapp',
  name: 'autosticker',
  alias: ['autostiker'],
  category: 'group',
  group: true,
  desc: 'Fotos/videos en el grupo se convierten automáticamente en sticker (#autosticker on/off)',

  async run({ sock, m, args, reply, prefix, isOwner }) {
    const check = await mod.requireAdmin(sock, m, isOwner)
    if (check.error) return reply(`❌ ${check.error}`)
    const arg = String(args[0] || '').toLowerCase()
    const now = auto.isOn(m.chat)
    if (!arg) return reply(`▨ *AUTOSTICKER*\nEstado: ${now ? '✓ Activado' : '✗ Desactivado'}\n\n${prefix}autosticker on — activar\n${prefix}autosticker off — desactivar\n\n_Las fotos/videos (máx. 10 segundos) se convierten automáticamente en sticker_`)
    if (['on', '1', 'aktif'].includes(arg)) { if (now) return reply('Ya está activado.'); auto.setOn(m.chat, true); return reply('✅ Autosticker activado. Las fotos/videos de este grupo se convertirán automáticamente en sticker.') }
    if (['off', '0', 'nonaktif'].includes(arg)) { if (!now) return reply('Ya está desactivado.'); auto.setOn(m.chat, false); return reply('✅ Autosticker desactivado.') }
    return reply(`Usa: ${prefix}autosticker on/off`)
  }
}
