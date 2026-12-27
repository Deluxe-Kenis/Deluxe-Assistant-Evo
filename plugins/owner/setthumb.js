// Ganti thumbnail menu tanpa buka file:
//   kirim gambar + caption .setthumb   |  reply gambar dengan .setthumb
//   .setthumb https://link-gambar.jpg  |  .setthumb reset (balik ke settings.js)
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
const FILE = path.join(__dirname, '..', '..', 'assets', 'thumbnail.jpg')

export default {
  name: 'setthumb',
  alias: ['gantithumb'],
  category: 'owner',
  owner: true,
  desc: 'Ganti thumbnail menu',

  async run({ m, text, reply, config, prefix }) {
    const t = text.trim()
    if (t.toLowerCase() === 'reset') {
      config.unset('thumbnail')
      return reply('Thumbnail dikembalikan ke nilai di settings.js')
    }
    if (/^https?:\/\//i.test(t)) {
      config.set('thumbnail', t)
      return reply('Thumbnail diganti ke URL tersebut.')
    }
    const target = m.isImage ? m : m.quoted?.type === 'imageMessage' ? m.quoted : null
    if (!target) return reply(`Kirim/reply gambar dengan caption ${prefix}setthumb, atau ${prefix}setthumb <url>`)
    const buf = await target.download()
    fs.mkdirSync(path.dirname(FILE), { recursive: true })
    fs.writeFileSync(FILE, buf)
    config.set('thumbnail', './assets/thumbnail.jpg')
    await reply('Thumbnail menu diganti. Coba ketik menu.')
  }
}
