// #menutema — cambia el tema de color de las tarjetas del menú HTML (sin reiniciar, se guarda en database/config.json)
//   #menutema                      lista de temas + tema activo
//   #menutema <nombre>             elegir tema (reze, neon, crimson, sakura, emerald, sunset, mono, auto)
//   #menutema custom #ff0066 #00ccff   colores propios (2 hex: principal + secundario)
//   #menutema kupu 0-6             número de mariposas volando (0 = apagado)
//   #menutema perhalaman 3-15      funciones por página en cada categoría
//   #menutema engine neon|lama     tarjeta nueva / tarjeta antigua
//   #menutema reset                volver al tema por defecto
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import config from '../../lib/config.js'
import _m149 from '../../lib/neonmenu.js'
const { THEMES, DEFAULT_THEME, HEX } = _m149

const EXTRA = { auto: 'Auto — colores según la miniatura del menú', custom: 'Personalizado — #menutema custom #hex1 #hex2' }
const norm = (h) => { const x = String(h || '').trim().toLowerCase(); return HEX.test(x) ? x : /^[0-9a-f]{6}$/.test(x) ? '#' + x : null }

export default {
  platform: 'whatsapp',
  name: 'menutema',
  alias: ['temamenu', 'menutheme', 'settemamenu'],
  category: 'owner',
  owner: true,
  desc: 'Cambiar el tema de color del menú HTML (#menutema <nombre>)',

  async run({ args, reply, prefix }) {
    if (!['false', '0', 'off'].includes(String(require('../../lib/config').get('lockMenu')).toLowerCase())) return reply('La apariencia del menú está bloqueada, no se puede cambiar.')
    const arg = (args[0] || '').toLowerCase()
    const now = String(config.get('menuTheme') || DEFAULT_THEME).toLowerCase()

    if (!arg) {
      const rows = [
        ...Object.entries(THEMES).map(([k, v]) => `${k === now ? '✅' : '▫️'} *${k}* — ${v.label}`),
        ...Object.entries(EXTRA).map(([k, v]) => `${k === now ? '✅' : '▫️'} *${k}* — ${v}`)
      ].join('\n')
      return reply(`🎨 *TEMA DEL MENÚ HTML*\nActivo: *${now}*\n\n${rows}\n\n` +
        `Elegir: ${prefix}menutema <nombre>\nColores propios: ${prefix}menutema custom #ff0066 #00ccff\n` +
        `Mariposas: ${prefix}menutema kupu 0-6 • Por página: ${prefix}menutema perhalaman 3-15\n` +
        `Tarjeta antigua: ${prefix}menutema engine lama • Restablecer: ${prefix}menutema reset\n\nLuego escribe ${prefix}menu para ver el resultado.`)
    }

    if (arg === 'reset') {
      ;['menuTheme', 'menuCustom', 'menuButterflies', 'menuPerPage', 'menuCard'].forEach((k) => config.unset(k))
      return reply(`✅ Tema del menú restablecido al valor por defecto (*${DEFAULT_THEME}*). Escribe ${prefix}menu.`)
    }

    if (arg === 'custom') {
      const a = norm(args[1]), b = norm(args[2] || args[1])
      if (!a || !b) return reply(`Formato: ${prefix}menutema custom #ff0066 #00ccff\n(2 colores hex; si solo pones uno, se usa para ambos)`)
      config.set('menuCustom', { a, b }); config.set('menuTheme', 'custom')
      return reply(`✅ Tema personalizado aplicado: ${a} + ${b}. Escribe ${prefix}menu.`)
    }

    if (arg === 'kupu') {
      const n = Number(args[1])
      if (!Number.isInteger(n) || n < 0 || n > 6) return reply(`Escribe un número del 0 al 6. Ejemplo: ${prefix}menutema kupu 3`)
      config.set('menuButterflies', n)
      return reply(`✅ Mariposas: ${n}${n === 0 ? ' (apagado)' : ''}.`)
    }

    if (arg === 'perhalaman') {
      const n = Number(args[1])
      if (!Number.isInteger(n) || n < 3 || n > 15) return reply(`Escribe un número del 3 al 15. Ejemplo: ${prefix}menutema perhalaman 6`)
      config.set('menuPerPage', n)
      return reply(`✅ ${n} funciones por página.`)
    }

    if (arg === 'engine') {
      const v = (args[1] || '').toLowerCase()
      if (!['neon', 'baru', 'lama', 'classic'].includes(v)) return reply(`Elige: ${prefix}menutema engine neon  o  ${prefix}menutema engine lama`)
      config.set('menuCard', v === 'neon' || v === 'baru' ? 'neon' : 'classic')
      return reply(`✅ Tarjeta del menú: *${v === 'neon' || v === 'baru' ? 'neon (nueva)' : 'antigua'}*.`)
    }

    if (!THEMES[arg] && !EXTRA[arg]) return reply(`El tema *${arg}* no existe. Escribe ${prefix}menutema para ver la lista.`)
    config.set('menuTheme', arg)
    await reply(`✅ Tema del menú: *${arg}*. Escribe ${prefix}menu para verlo.`)
  }
}
