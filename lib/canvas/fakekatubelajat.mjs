/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : 𝘾𝙍𝙀𝘼𝙏𝙊𝙍 : @rnzdzy_
 * © : 𝙒𝙃𝘼𝙏𝙎𝘼𝙋𝙋 : wa.me/6283165835004
 * © : 𝘾𝙃𝘼𝙉𝙉𝙀𝙇 : https://whatsapp.com/channel/0029Vb91zWW2UPBL81ZqwJ39
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

import { rbRun, rbRegister } from '../plugins.js'
import { wrapPlugin } from '../plugins.js'

import { createCanvas, loadImage } from '@napi-rs/canvas';
import axios from 'axios';
import { config as config } from '../plugins.js'

const feature = async ({ rbG, rbLib }) => {
  const pluginConfig = {
      name: 'fakekartupelajar',
      alias: [],
      category: 'maker',
      description: 'Bikin fake kartu pelajar (buat konten/gaguan doang)',
      usage: '.fakekartupelajar <nama> | <sekolah>',
      example: '.fakekartupelajar Kaguya | SMA Negeri 02',
      isOwner: false,
      isPremium: false,
      isGroup: false,
      isPrivate: false,
      cooldown: 5,
      energi: 1,
      isEnabled: true
  }

  const TEMPLATE_URL = 'https://i.imgur.com/kartupelajar-template.png'

  async function downloadImage(url) {
      const response = await axios.get(url, { responseType: 'arraybuffer' })
      return Buffer.from(response.data)
  }

  async function generateFakeKartuPelajar(nama, sekolah) {
      const templateBuffer = await downloadImage(TEMPLATE_URL)
      const template = await loadImage(templateBuffer)
      
      const canvas = createCanvas(template.width, template.height)
      const ctx = canvas.getContext('2d')
      
      ctx.drawImage(template, 0, 0)
      
      ctx.font = 'bold 12px "Arial"'
      ctx.fillStyle = '#000000'
      ctx.textAlign = 'center'
      
      ctx.fillText(nama.toUpperCase(), canvas.width / 2, 160)
      ctx.fillText(sekolah.toUpperCase(), canvas.width / 2, 190)
      
      const nisn = Math.floor(Math.random() * 10000000000)
      ctx.font = '10px "Arial"'
      ctx.fillText(`NISN: ${nisn}`, canvas.width / 2, 230)
      
      return canvas.toBuffer('image/png')
  }

  async function handler(m, { sock }) {
      const text = m.args.join(' ') || m.text?.trim() || ''
      if (!text) return m.reply(`*Cara pakai:*\n${m.prefix}fakekartupelajar <nama> | <sekolah>\nContoh: .fakekartupelajar Kaguya | SMA 02`)
      
      const parts = text.split('|').map(p => p.trim())
      const nama = parts[0] || 'Darling'
      const sekolah = parts[1] || 'SMA Negeri Zero'
      
      m.react('💕')
      await m.reply(`⏳ *Processing...*`)
      
      try {
          const imageBuffer = await generateFakeKartuPelajar(nama, sekolah)
          await sock.sendMessage(m.chat, { image: imageBuffer, caption: `💕 *FAKE KARTU PELAJAR* 💕\n\n✅ Nama: ${nama}\n🏫 Sekolah: ${sekolah}\n\n💗 *Kaguya:* Ini kartu pelajarnya darling~` }, { quoted: m })
          m.react('✅')
      } catch (err) {
          m.react('💔')
          m.reply(`Error: ${err.message}`)
      }
  }

  pluginConfig.category = 'maker'
  const __plugin = wrapPlugin(pluginConfig, handler)
  __plugin.limit = true

  __plugin.native = true
  return __plugin
}

rbRegister("maker/fakekatubelajat", feature)

let handler = (m, ctx) => rbRun("maker/fakekatubelajat", m, ctx)

handler.command = ['fakekartupelajar']
handler.help = ['.fakekartupelajar <nama> | <sekolah>']
handler.tags = ['maker']
handler.description = 'Bikin fake kartu pelajar (buat konten/gaguan doang)'
handler.example = '.fakekartupelajar Kaguya | SMA Negeri 02'
handler.limit = true

export default handler
