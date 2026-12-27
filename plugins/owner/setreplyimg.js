// kirim/reply gambar + .setreplyimg | .setreplyimg https://link.jpg | .setreplyimg reset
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
  desc: 'Ganti gambar send reply',

  async run({ m, text, reply, config, prefix }) {
    const t = text.trim()
    if (t.toLowerCase() === 'reset') {
      config.unset('replyImage'); clearCache()
      return reply('Gambar reply kembali mengikuti thumbnail menu.')
    }
    if (/^https?:\/\//i.test(t)) {
      config.set('replyImage', t); clearCache()
      return reply('Gambar reply diganti ke URL tersebut.')
    }
    const target = m.isImage ? m : m.quoted?.type === 'imageMessage' ? m.quoted : null
    if (!target) return reply(`Kirim/reply gambar dengan caption ${prefix}setreplyimg, atau ${prefix}setreplyimg <url>`)
    const buf = await target.download()
    fs.mkdirSync(path.dirname(FILE), { recursive: true })
    fs.writeFileSync(FILE, buf)
    config.set('replyImage', './assets/reply.jpg'); clearCache()
    await reply('Gambar reply diganti.')
  }
}
