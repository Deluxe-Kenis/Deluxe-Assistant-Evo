import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname

import fs from 'fs'
import path from 'path'
import menustyle from '../../lib/menustyle.js'
import _m155 from '../../lib/thumb.js'
const { getThumb } = _m155

export default {
  platform: 'whatsapp', // solo WhatsApp (oculto y rechazado en Telegram)
  name: 'setmenu',
  alias: ['setrich', 'setmenurich'], // #setrich v1 / v2 = #setmenu rich v1 / v2
  category: 'owner',
  owner: true,
  desc: 'Elegir la apariencia del menú: rich v1 - v6, o estilos v1 - v11',

  async run(ctx) {
    if (!['false', '0', 'off'].includes(String(require('../../lib/config').get('lockMenu')).toLowerCase())) return ctx.reply('La apariencia del menú está bloqueada, no se puede cambiar.')
    const { m, text, reply, config, prefix } = ctx
    let id = text.trim().toLowerCase()
    if (['setrich', 'setmenurich'].includes(String(ctx.command || '').toLowerCase())) id = ('rich ' + id).trim() // #setrich v1 -> rich v1
    // ---- modo de apariencia: #setmenu rich v1 - v5 (igual que #uimode, sin reiniciar) ----
    //   rich v1 = tarjeta HTML neón (tema de color: #menutema)   rich v2 = tarjeta HTML lisa
    //   rich v3 = tarjeta HTML rojo oscuro + bienvenida (lib/richmenu-v3.js, plantilla lib/rich-rvo/richv3.html)
    const MODE_ALIAS = { rich: 'rich', html: 'rich', kartu: 'rich', card: 'rich' }
    const SKIN_ALIAS = { polos: 'v2', bersih: 'v2', flat: 'v2', clean: 'v2', glass: 'glass', blueglass: 'glass' } // atajos antiguos
    const parts = id.replace(/[-_]/g, ' ').replace(/^(rich|html|kartu|card)(v?[123456])$/, '$1 $2').split(/\s+/).filter(Boolean)
    const richVer = parts.length > 1 ? parts[1].replace(/^v?/, 'v') : ''
    const mode = SKIN_ALIAS[parts[0]] ? 'rich' : MODE_ALIAS[parts[0]]
    const ver = SKIN_ALIAS[parts[0]] || richVer
    if (mode === 'rich') {
      const curCard = String(config.get('menuCard') || 'neon').toLowerCase()
      const cur = curCard === 'classic' ? 'v2' : ['v3', 'v4', 'v5', 'v6'].includes(curCard) ? curCard : 'v1'
      const rows = `• ${prefix}setmenu rich v6 — Tarjeta azul claro + cuadrícula de categorías\n• ${prefix}setmenu rich v1 — Tarjeta de menú HTML neón\n• ${prefix}setmenu rich v2 — Tarjeta de menú HTML plana y limpia\n• ${prefix}setmenu rich v3 — Tarjeta de menú HTML rojo oscuro + bienvenida\n• ${prefix}setmenu rich v4 — Tarjeta de menú HTML interactiva (buscar y páginas)\n• ${prefix}setmenu rich v5 — Tarjeta de menú HTML azul + banner anime`
      if (!ver) {
        try { return await menustyle.pickerRich(ctx, await getThumb(), cur) }
        catch (e) { console.error('[setmenu rich]', e.message); return reply(`Menú rich actual: ${cur}\n${rows}`) }
      }
      if (!['v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'glass'].includes(ver)) return reply(`Versión rich no válida. Elige de v1 a v6.\n${rows}`)
      require('../../lib/uimode').set('rich')
      config.set('richMenu', true)
      if (ver === 'v2' || ver === 'glass') { config.set('menuCard', 'classic'); config.set('rzplusSkin', ver === 'glass' ? 'rzplus' : 'polos') }
      else { config.set('menuCard', ver === 'v1' ? 'neon' : ver); config.unset('rzplusSkin') }
      const label = `RICH ${ver === 'glass' ? 'V2 (glass)' : ver.toUpperCase()}`
      return reply(`✅ Menú cambiado a *${label}*.\nEscribe ${prefix}menu para probarlo. Para volver a la apariencia por defecto: ${prefix}setmenu default`)
    }
    const manual = [
      `• ${prefix}setmenu default — apariencia por defecto`,
      `• ${prefix}setmenu rich v1 — Tarjeta de menú HTML neón`,
      `• ${prefix}setmenu rich v2 — Tarjeta de menú HTML plana y limpia`,
      `• ${prefix}setmenu rich v3 — Tarjeta de menú HTML rojo oscuro + bienvenida`,
      `• ${prefix}setmenu rich v4 — Tarjeta de menú HTML interactiva (buscar y páginas)`,
      `• ${prefix}setmenu rich v5 — Tarjeta de menú HTML azul + banner anime`,
      `• ${prefix}setmenu rich v6 — Tarjeta de menú azul claro + cuadrícula de categorías`,
      ...menustyle.STYLES.map((s) => `• ${prefix}setmenu ${s.id} — ${s.desc}`)
    ].join('\n')
    if (!id) {
      try { return await menustyle.picker(ctx, await getThumb()) }
      catch (e) { console.error('[setmenu]', e.message); return reply(`Estilo actual: ${menustyle.current()}\n${manual}`) }
    }
    if (['default', 'bawaan', 'asli'].includes(id)) {
      require('../../lib/uimode').set('default')
      config.set('menuStyle', 'default')
      return reply(`Estilo del menú restablecido a *default* (apariencia por defecto). Escribe ${prefix}menu`)
    }
    if (!menustyle.STYLES.some((s) => s.id === id)) return reply(`Opción no válida.\n${manual}`)
    require('../../lib/uimode').set('default') // los estilos v1-v11 solo se muestran en el menú de Haimiya
    config.set('menuStyle', id)
    // como en Haimiya MD: #setmenu v1 enviando/respondiendo una imagen = también cambia la foto del menú
    const img = m.isImage ? m : m.quoted?.type === 'imageMessage' ? m.quoted : null
    if (img) {
      const file = path.join(__dirname, '..', '..', 'assets', 'thumbnail.jpg')
      fs.writeFileSync(file, await img.download())
      config.set('thumbnail', './assets/thumbnail.jpg')
    }
    const note = ['v2', 'v10'].includes(id) && !menustyle.hasGif() ? `\nAún no hay GIF, por ahora se usa una imagen. Instálalo con ${prefix}setgif` : ''
    await reply(`Estilo del menú cambiado a ${id}. Escribe ${prefix}menu${img ? '\nTambién se cambió la foto del menú.' : ''}${note}`)
  }
}
