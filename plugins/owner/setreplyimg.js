// envía/responde imagen + #setreplyimg | #setreplyimg https://enlace.jpg | #setreplyimg reset
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import _m157 from '../../lib/replystyle.js'
const { clearCache } = _m157
const FILE = path.join(__dirname, '..', '..', 'assets', 'reply.jpg')

export default {
  name: 'setreplyimg',
  alias: ['setreplygambar', 'gantireply'],
  category: 'owner',
  owner: true,
  desc: 'Cambiar la imagen de la respuesta',

  async run({ m, text, reply, config, prefix }) {
    const t = text.trim()
    if (t.toLowerCase() === 'reset') {
      config.unset('replyImage'); clearCache()
      return reply('La imagen de respuesta vuelve a usar la miniatura del menú.')
    }
    if (/^https?:\/\//i.test(t)) {
      config.set('replyImage', t); clearCache()
      return reply('Imagen de respuesta cambiada a esa URL.')
    }
    const target = m.isImage ? m : m.quoted?.type === 'imageMessage' ? m.quoted : null
    if (!target) return reply(`Envía/responde a una imagen con el caption ${prefix}setreplyimg, o ${prefix}setreplyimg <url>`)
    const buf = await target.download()
    fs.mkdirSync(path.dirname(FILE), { recursive: true })
    fs.writeFileSync(FILE, buf)
    config.set('replyImage', './assets/reply.jpg'); clearCache()
    await reply('Imagen de respuesta cambiada.')
  }
}
