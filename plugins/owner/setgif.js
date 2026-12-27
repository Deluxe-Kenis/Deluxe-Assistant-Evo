// responde/envía un GIF o video con #setgif  |  #setgif reset
import fs from 'fs'
import _m154 from '../../lib/menustyle.js'
const { GIF } = _m154

export default {
  name: 'setgif',
  category: 'owner',
  owner: true,
  desc: 'Cambiar el GIF del menú',

  async run({ m, text, reply, prefix }) {
    if (text.trim().toLowerCase() === 'reset') { fs.rmSync(GIF, { force: true }); return reply('GIF del menú eliminado.') }
    const target = m.type === 'videoMessage' ? m : m.quoted?.type === 'videoMessage' ? m.quoted : null
    if (!target) return reply(`Envía/responder con un GIF o video corto usando ${prefix}setgif`)
    fs.writeFileSync(GIF, await target.download())
    await reply(`GIF del menú guardado. Usa ${prefix}setmenu v10 o v2`)
  }
}
