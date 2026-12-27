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
      name: 'fakeidcard',
      alias: [],
      category: 'maker',
      description: 'Bikin fake ID Card (buat konten/gaguan doang)',
      usage: '.fakeidcard <nama> | <jabatan>',
      example: '.fakeidcard Kaguya | CEO',
      isOwner: false,
      isPremium: false,
      isGroup: false,
      isPrivate: false,
      cooldown: 5,
      energi: 1,
      isEnabled: true
  }

  const TEMPLATE_URL = 'https://i.imgur.com/idcard-template.png'

  async function downloadImage(url) {
      const response = await axios.get(url, { responseType: 'arraybuffer' })
      return Buffer.from(response.data)
  }

  async function generateFakeIDCard(nama, jabatan) {
      const templateBuffer = await downloadImage(TEMPLATE_URL)
      const template = await loadImage(templateBuffer)
      
      const canvas = createCanvas(template.width, template.height)
      const ctx = canvas.getContext('2d')
      
      ctx.drawImage(template, 0, 0)
      
      ctx.font = 'bold 14px "Arial"'
      ctx.fillStyle = '#000000'
      ctx.textAlign = 'center'
      
      ctx.fillText(nama.toUpperCase(), canvas.width / 2, 180)
      ctx.fillText(jabatan.toUpperCase(), canvas.width / 2, 220)
      
      const idNo = 'ID-' + Math.random().toString(36).substring(2, 10).toUpperCase()
      ctx.font = '10px "Arial"'
      ctx.fillText(idNo, canvas.width / 2, 270)
      
      return canvas.toBuffer('image/png')
  }

  async function handler(m, { sock }) {
      const text = m.args.join(' ') || m.text?.trim() || ''
      if (!text) return m.reply(`*Cara pakai:*\n${m.prefix}fakeidcard <nama> | <jabatan>\nContoh: .fakeidcard Kaguya | CEO`)
      
      const parts = text.split('|').map(p => p.trim())
      const nama = parts[0] || 'Darling'
      const jabatan = parts[1] || 'CEO'
      
      m.react('💕')
      await m.reply(`⏳ *Processing...*`)
      
      try {
          const imageBuffer = await generateFakeIDCard(nama, jabatan)
          await sock.sendMessage(m.chat, { image: imageBuffer, caption: `💕 *FAKE ID CARD* 💕\n\n✅ Nama: ${nama}\n📌 Jabatan: ${jabatan}\n\n💗 *Kaguya:* Ini ID card nya darling~` }, { quoted: m })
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

rbRegister("maker/fakeidcard", feature)

let handler = (m, ctx) => rbRun("maker/fakeidcard", m, ctx)

handler.command = ['fakeidcard']
handler.help = ['.fakeidcard <nama> | <jabatan>']
handler.tags = ['maker']
handler.description = 'Bikin fake ID Card (buat konten/gaguan doang)'
handler.example = '.fakeidcard Kaguya | CEO'
handler.limit = true

export default handler
