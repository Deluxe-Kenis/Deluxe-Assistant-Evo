// .cyclops — game HTML (rich card) Cyclops Optic Blast
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'

export default {
  platform: 'whatsapp',
  name: 'cyclops',
  alias: ['cyclopsgame'],
  category: 'marvel',
  desc: 'Game Cyclops Optic Blast (rich)',

  async run({ sock, m, reply }) {
    try {
      const html = fs.readFileSync(path.join(__dirname, '..', '..', 'lib', 'games', 'cyclops.html'), 'utf8')
      await require('../../lib/rich-rvo/richui.cjs').sendHtml(sock, m.chat, html, 'Cyclops Game')
    } catch (e) {
      console.log('[CYCLOPS]', e.message)
      reply('Game gagal dikirim: ' + e.message)
    }
  }
}
