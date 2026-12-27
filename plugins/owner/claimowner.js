// Registra tu cuenta como owner usando el código de la consola del bot (solo chat privado).
//   #claimowner <código>      alias: #jadiowner
import claim from '../../lib/claimowner.js'

export default {
  platform: 'whatsapp',
  name: 'claimowner',
  alias: ['jadiowner'],
  category: 'owner',
  private: true,
  desc: 'Registra tu cuenta como owner con el código de la consola del bot (chat privado)',

  async run({ m, args, isOwner, prefix, reply }) {
    if (isOwner) return reply('Ya estás registrado como owner. ✓')
    if (!args[0]) return reply(`Mira el código en la consola/terminal del bot (se imprime al conectarse), luego envía:\n${prefix}claimowner <código>`)
    const r = claim.tryClaim([m.sender, ...m.altIds], args[0])
    if (r.error) return reply(`✗ ${r.error}`)
    await reply(`✓ Esta cuenta ya está registrada como *owner* (ID ${r.id}).\nElimina el mensaje con el código.`)
  }
}
