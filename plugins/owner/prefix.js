// #addprefix <símbolo>   #delprefix <símbolo>   #listprefix — gestionar prefijos de comandos (config 'prefix').
import config from '../../lib/config.js'

const now = () => [].concat(config.get('prefix') || ['.']).map(String).filter(Boolean)

export default {
  name: 'addprefix',
  alias: ['delprefix', 'listprefix'],
  category: 'owner',
  owner: true,
  desc: 'Añadir / quitar / ver prefijos de comandos',

  async run({ command, text, prefix, reply }) {
    const cur = now()
    const arg = String(text || '').trim()

    if (command === 'listprefix') {
      return reply(`📋 *LISTA DE PREFIJOS*\n\nPrefijos activos: *${cur.join('  ')}*\nTotal: *${cur.length}*`)
    }

    if (command === 'addprefix') {
      if (!arg) return reply(`📝 *AÑADIR PREFIJO*\n\nUsa: ${prefix}addprefix [símbolo]\nEjemplo: ${prefix}addprefix ~\n\nPrefijo de 1-2 caracteres, sin letras/números.\nActivos ahora: ${cur.join(' ')}`)
      if (arg.length > 2 || /\s/.test(arg)) return reply('❌ El prefijo debe tener máximo 2 caracteres y sin espacios.')
      if (/[a-z0-9]/i.test(arg)) return reply('❌ El prefijo no puede ser letra/número (podría activar comandos desde charlas normales).')
      if (cur.includes(arg)) return reply(`❌ ¡El prefijo *${arg}* ya existe!`)
      config.set('prefix', [...cur, arg])
      return reply(`✅ ¡Prefijo *${arg}* añadido!\n\nPrefijos activos: ${[...cur, arg].join(' ')}`)
    }

    // delprefix
    if (!arg) return reply(`📝 *QUITAR PREFIJO*\n\nPrefijos activos: ${cur.join(' ')}\n\nUsa: ${prefix}delprefix [símbolo]`)
    if (!cur.includes(arg)) return reply(`❌ ¡Prefijo *${arg}* no encontrado!`)
    if (cur.length <= 1) return reply('❌ No se puede quitar el último prefijo (el bot ya no podría ser invocado).')
    const next = cur.filter((p) => p !== arg)
    config.set('prefix', next)
    return reply(`✅ Prefijo *${arg}* eliminado.\n\nPrefijos activos: ${next.join(' ')}`)
  }
}
