// Cambia la miniatura del menú sin abrir archivos:
//   envía imagen + caption #setthumb   |  responde a una imagen con #setthumb
//   #setthumb https://enlace-imagen.jpg  |  #setthumb reset (vuelve a settings.js)
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
const FILE = path.join(__dirname, '..', '..', 'assets', 'thumbnail.jpg')

export default {
  name: 'setthumb',
  alias: ['gantithumb'],
  category: 'owner',
  owner: true,
  desc: 'Cambiar la miniatura del menú',

  async run({ m, text, reply, config, prefix }) {
    const t = text.trim()
    if (t.toLowerCase() === 'reset') {
      config.unset('thumbnail')
      return reply('Miniatura restablecida al valor de settings.js')
    }
    if (/^https?:\/\//i.test(t)) {
      config.set('thumbnail', t)
      return reply('Miniatura cambiada a esa URL.')
    }
    const target = m.isImage ? m : m.quoted?.type === 'imageMessage' ? m.quoted : null
    if (!target) return reply(`Envía/responde a una imagen con el caption ${prefix}setthumb, o ${prefix}setthumb <url>`)
    const buf = await target.download()
    fs.mkdirSync(path.dirname(FILE), { recursive: true })
    fs.writeFileSync(FILE, buf)
    config.set('thumbnail', './assets/thumbnail.jpg')
    await reply('Miniatura del menú cambiada. Prueba escribiendo menu.')
  }
}
