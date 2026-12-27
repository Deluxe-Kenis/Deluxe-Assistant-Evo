// cr: Haimiya MD — obliga a unirse al canal de WhatsApp antes de usar el bot (luego obliga a #daftar, que ya existía).
//   #wajibjoin                       -> estado
//   #wajibjoin on | off              -> activar / desactivar
//   #wajibjoin link <url> [url2]     -> fijar enlace del canal (máx. 2 botones); si no, se usa global.linkChannel
//   #wajibjoin ttl <días>            -> la confirmación caduca tras N días (por defecto 3, 0 = nunca)
//   #wajibjoin reset <número>        -> pedir a ese usuario que confirme de nuevo
//   #sudahjoin                       -> (usuario) confirmar que ya entró
import config from '../../lib/config.js'
import gate from '../../lib/joingate.js'

const wajibjoin = {
  platform: 'whatsapp',
  name: 'wajibjoin',
  alias: ['forcejoin', 'requirejoin'],
  category: 'owner',
  owner: true,
  desc: 'Exigir unirse al canal WA antes de usar el bot (#wajibjoin on|off|link)',

  async run({ args, reply, prefix }) {
    const a = String(args[0] || '').toLowerCase()
    const ls = gate.links()
    if (a === 'on' || a === 'off') {
      if (a === 'on' && !ls.length) return reply(`❌ Aún no se configuró el enlace del canal.\nConfigúralo primero: ${prefix}wajibjoin link https://whatsapp.com/channel/xxxx`)
      config.set('requireJoin', a === 'on')
      return reply(a === 'on' ? '✅ Obligación de unirse al canal *activada*. Los usuarios nuevos deben confirmar que entraron y luego #daftar.' : '❌ Obligación de unirse al canal *desactivada*.')
    }
    if (a === 'link') {
      const urls = args.slice(1).filter((u) => /^https?:\/\/whatsapp\.com\/channel\/\S+/i.test(u)).slice(0, 2)
      if (!urls.length) return reply(`Ejemplo: ${prefix}wajibjoin link https://whatsapp.com/channel/xxxxxxxx`)
      config.set('joinLinks', urls)
      return reply(`✅ Enlaces del canal guardados:\n${urls.join('\n')}`)
    }
    if (a === 'ttl') {
      const d = parseInt(args[1])
      if (!Number.isFinite(d) || d < 0 || d > 365) return reply(`Ejemplo: ${prefix}wajibjoin ttl 3  (0 = nunca caduca)`)
      config.set('joinTtlDays', d)
      return reply(d ? `✅ La confirmación de entrada vale *${d} días*; luego se pedirá al usuario pulsar "Sudah Join" de nuevo.` : '✅ La confirmación de entrada no caducará.')
    }
    if (a === 'reset') {
      const n = String(args[1] || '').replace(/\D/g, '')
      if (!n) return reply(`Ejemplo: ${prefix}wajibjoin reset 6281234567890`)
      return reply(gate.reset(n + '@s.whatsapp.net') ? '✅ Estado de entrada del usuario reiniciado.' : 'Ese usuario no estaba registrado.')
    }
    return reply(`*▢ OBLIGAR A UNIRSE AL CANAL*\nEstado : ${gate.isOn() ? '🟢 activo' : '⚪ inactivo'}\nCanal: ${ls.length ? '\n' + ls.join('\n') : '_sin configurar_'}\nConfirmados: ${gate.count()} usuarios · validez ${gate.ttlDays() || '∞'} días\n\n${prefix}wajibjoin on | off\n${prefix}wajibjoin link <url> [url2]\n${prefix}wajibjoin ttl <días>\n${prefix}wajibjoin reset <número>\n\n_Nota: WhatsApp no puede comprobar follow/unfollow automáticamente; la confirmación del usuario caduca según ttl y se pide de nuevo._`)
  }
}

const sudahjoin = {
  platform: 'whatsapp',
  name: 'sudahjoin',
  alias: ['verifjoin', 'sudahjoinsaluran'],
  category: 'main',
  desc: 'Confirmar que ya te uniste al canal del bot',

  async run({ m, reply, prefix }) {
    if (!gate.isOn()) return reply('ℹ️ La obligación de unirse al canal no está activa, puedes usar el bot directamente.')
    if (gate.isJoined([m.sender, ...m.altIds])) return reply(`✅ Ya estás confirmado.\nContinúa registrándote con ${prefix}daftar nombre, edad`)
    gate.markJoined([m.sender, ...m.altIds])
    return reply(`✅ ¡Gracias por unirte al canal!\nAhora regístrate primero: *${prefix}daftar nombre, edad*\nEjemplo: ${prefix}daftar Budi, 18`)
  }
}

export default [wajibjoin, sudahjoin]
