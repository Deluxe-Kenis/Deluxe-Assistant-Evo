// .autosticker on|off (admin grup) — foto/video (maks 10 dtk) yang dikirim di grup otomatis jadi stiker. Hook di handler.js.
import auto from '../../lib/group/autosticker.js'
import mod from '../../lib/group/moderation.js'

export default {
  platform: 'whatsapp',
  name: 'autosticker',
  alias: ['autostiker'],
  category: 'group',
  group: true,
  desc: 'Foto/video di grup otomatis jadi stiker (.autosticker on/off)',

  async run({ sock, m, args, reply, prefix, isOwner }) {
    const check = await mod.requireAdmin(sock, m, isOwner)
    if (check.error) return reply(`❌ ${check.error}`)
    const arg = String(args[0] || '').toLowerCase()
    const now = auto.isOn(m.chat)
    if (!arg) return reply(`▨ *AUTOSTICKER*\nStatus: ${now ? '✓ Aktif' : '✗ Nonaktif'}\n\n${prefix}autosticker on — aktifkan\n${prefix}autosticker off — nonaktifkan\n\n_Foto/video (maks 10 detik) otomatis jadi stiker_`)
    if (['on', '1', 'aktif'].includes(arg)) { if (now) return reply('Sudah aktif.'); auto.setOn(m.chat, true); return reply('✅ Autosticker aktif. Foto/video di grup ini akan otomatis jadi stiker.') }
    if (['off', '0', 'nonaktif'].includes(arg)) { if (!now) return reply('Sudah nonaktif.'); auto.setOn(m.chat, false); return reply('✅ Autosticker dimatikan.') }
    return reply(`Gunakan: ${prefix}autosticker on/off`)
  }
}
