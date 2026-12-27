import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)

import menu from '../../lib/menu.js'
import richmenu from '../../lib/richmenu.js'

export default {
  name: 'menu',
  alias: ['help', 'allmenu', 'listmenu'],
  category: 'main',
  desc: 'Muestra el menú (menu | menu <categoría> | allmenu)',

  async run(ctx) {
    const { command, args } = ctx
    const which = command === 'allmenu' ? 'all' : command === 'listmenu' ? 'list' : (args[0] || '').toLowerCase() || undefined
    // Menú por defecto (lib/rezemenu.js) = vista principal. Si está desactivado (#set rezeMenu false), falla,
    // o se usa `#menu rich` / `#menu text` -> pasa a la tarjeta HTML / menú de texto de abajo.
    if (await require('../../lib/rezemenu').send(ctx, which)) return
    // Tarjeta RICH HTML (lib/richmenu.js) para #menu / #menu <categoría> / #allmenu.
    // Si falla, está desactivada (#set richMenu false) o se usa `#menu text` -> menú de texto antiguo de abajo.
    if (which !== 'list' && await richmenu.send(ctx, which)) return
    const plain = which === 'text' || which === 'biasa' ? undefined : which
    await menu.send(ctx, menu.build(ctx, plain), !plain || plain === 'list', plain)
  }
}
