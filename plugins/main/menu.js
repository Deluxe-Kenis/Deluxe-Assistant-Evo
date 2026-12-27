import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)

import menu from '../../lib/menu.js'
import richmenu from '../../lib/richmenu.js'

export default {
  name: 'menu',
  alias: ['help', 'allmenu', 'listmenu'],
  category: 'main',
  desc: 'Tampilkan menu (menu | menu <kategori> | allmenu)',

  async run(ctx) {
    const { command, args } = ctx
    const which = command === 'allmenu' ? 'all' : command === 'listmenu' ? 'list' : (args[0] || '').toLowerCase() || undefined
    // Menu default (lib/rezemenu.js) = tampilan utama. Dimatikan (.set rezeMenu false), gagal, atau
    // `.menu rich` / `.menu text` -> jatuh ke kartu HTML / menu teks di bawah.
    if (await require('../../lib/rezemenu').send(ctx, which)) return
    // Kartu RICH HTML (lib/richmenu.js) untuk .menu / .menu <kategori> / .allmenu.
    // Gagal, dimatikan (.set richMenu false) atau `.menu text` -> menu teks lama di bawah.
    if (which !== 'list' && await richmenu.send(ctx, which)) return
    const plain = which === 'text' || which === 'biasa' ? undefined : which
    await menu.send(ctx, menu.build(ctx, plain), !plain || plain === 'list', plain)
  }
}
