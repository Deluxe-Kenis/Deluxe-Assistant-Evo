// .thor — game HTML (rich card) Thor vs Doctor Doom
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'

export default {
  platform: 'whatsapp',
  name: 'thor',
  alias: ['thorvsdoom', 'thorgame'],
  category: 'marvel',
  desc: 'Game Thor vs Doctor Doom (rich)',

  async run({ sock, m, reply }) {
    try {
      const html = fs.readFileSync(path.join(__dirname, '..', '..', 'lib', 'games', 'thor.html'), 'utf8')
      await require('../../lib/rich-rvo/richui.cjs').sendHtml(sock, m.chat, html, 'Thor vs Doom')
    } catch (e) {
      console.log('[THOR]', e.message)
      reply('Game gagal dikirim: ' + e.message)
    }
  }
}
