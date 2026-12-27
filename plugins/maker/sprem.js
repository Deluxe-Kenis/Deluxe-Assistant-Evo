// .sprem — reply sticker (WEBP biasa atau audio sticker) -> dikirim ulang dengan atribut AI/avatar/premium.
// Cara tidak resmi: penanda hanya ditulis di metadata sticker, bisa berhenti jalan kalau WhatsApp mengubah cara bacanya.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import crypto from 'crypto'
const baileys = require('@whiskeysockets/baileys')

function buildStickerExif(metadata) {
  const json = Buffer.from(JSON.stringify(metadata), 'utf-8')
  const exif = Buffer.concat([
    Buffer.from([0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57, 0x07, 0x00]),
    Buffer.alloc(4),
    Buffer.from([0x16, 0x00, 0x00, 0x00]),
    json
  ])
  exif.writeUInt32LE(json.length, 14)
  return exif
}
function makeChunk(type, data) {
  const size = Buffer.alloc(4); size.writeUInt32LE(data.length, 0)
  return Buffer.concat([Buffer.from(type), size, data, data.length % 2 === 1 ? Buffer.from([0]) : Buffer.alloc(0)])
}
function setWebpExif(webp, metadata) {
  if (webp.slice(0, 4).toString() !== 'RIFF' || webp.slice(8, 12).toString() !== 'WEBP') throw new Error('File bukan WEBP valid.')
  const chunks = []
  let offset = 12
  while (offset + 8 <= webp.length) {
    const type = webp.slice(offset, offset + 4).toString()
    const size = webp.readUInt32LE(offset + 4)
    const end = offset + 8 + size + (size % 2)
    if (end > webp.length) break
    if (type !== 'EXIF') chunks.push(webp.slice(offset, end))
    offset = end
  }
  const body = Buffer.concat([...chunks, makeChunk('EXIF', buildStickerExif(metadata))])
  const header = Buffer.alloc(12)
  header.write('RIFF', 0); header.writeUInt32LE(body.length + 4, 4); header.write('WEBP', 8)
  return Buffer.concat([header, body])
}

export default {
  name: 'sprem',
  alias: ['stickerprem', 'spremium'],
  category: 'maker',
  platform: 'whatsapp',
  desc: 'Jadikan sticker bertanda premium/AI (reply sticker)',

  async run({ sock, m, reply, react }) {
    const jid = m.chat
    const q = m.quoted
    if (!q?.message) return reply('⚠️ Reply sticker dulu.\nContoh: reply sticker yang mau dijadikan premium lalu ketik .sprem')
    try {
      await react('⏳')
      const inner = baileys.normalizeMessageContent(q.message) || {}

      // 1) audio sticker: kirim ulang dengan flag AI/premium
      const audioSticker = inner.audioStickerMessage?.message?.stickerMessage
      if (audioSticker) {
        if (!audioSticker.audioMessage) { await react('❌'); return reply('⚠️ Audio sticker ketemu, tapi data audionya kosong.') }
        const content = {
          ...(m.isGroup && { messageContextInfo: { messageSecret: crypto.randomBytes(32).toString('base64') } }),
          audioStickerMessage: { message: { stickerMessage: { ...audioSticker, isAiSticker: true, premium: 1, isAvatar: false, isLottie: false, stickerSentTs: Date.now() } } }
        }
        const opts = m.isGroup
          ? { additionalAttributes: { expiration: '604800' } }
          : {
              additionalAttributes: { peer_recipient_pn: jid },
              additionalNodes: [{ tag: 'biz', attrs: {}, content: [{ tag: 'quality_control', attrs: { decision_id: crypto.randomBytes(20).toString('hex') }, content: [{ tag: 'decision_source', attrs: { value: 'df' } }] }] }]
            }
        await sock.relayMessage(jid, content, opts)
        return react('✅')
      }

      // 2) sticker WEBP biasa
      const st = inner.stickerMessage
      if (!st) { await react('❌'); return reply('⚠️ Reply sticker WEBP biasa atau audio sticker dulu.') }
      if (st.mimetype !== 'image/webp') { await react('❌'); return reply('⚠️ Ini bukan sticker WEBP biasa (Lottie/lainnya belum didukung).') }

      const buf = await q.download()
      if (!buf || !Buffer.isBuffer(buf) || !buf.length) { await react('❌'); return reply('Gagal mengunduh sticker.') }
      const botName = global.botName || 'Haimiya MD'
      const webp = setWebpExif(buf, {
        'sticker-pack-id': '2be7e369-b5ce-4706-a3d4-f78805a20328',
        'sticker-pack-name': `create by ${botName}`,
        'sticker-pack-publisher': botName,
        'accessibility-text': `BOT ${botName}`,
        'android-app-store-link': 'https://whatsapp.com',
        'ios-app-store-link': 'https://whatsapp.com/ios',
        emojis: ['🦸', '😴', '😌'],
        'is-from-sticker-maker': 0,
        'is-avatar-sticker': 1,
        'avatar-sticker-template-id': 'whatsapp',
        'is-ai-sticker': 1,
        'is-avatar-country-sticker': 1,
        'is-avatar-instant-sticker': 1,
        'sticker-maker-source-type': 4,
        'is-avatar-social-sticker': 1,
        'avatar-sticker-style': 'whatsapp',
        'avatar-sticker-revision-id': '2026',
        'is-from-user-created-pack': 1,
        'origin-pack-id': 'whatsapp',
        'is-text-sticker': 1,
        premium: 1
      })
      const media = await baileys.prepareWAMessageMedia({ sticker: webp }, { upload: sock.waUploadToServer })
      const content = {
        messageContextInfo: { limitSharingV2: { sharingLimited: true, trigger: 'CHAT_SETTING', limitSharingSettingTimestamp: Date.now().toString(), initiatedByMe: true } },
        stickerMessage: { ...media.stickerMessage, isAnimated: st.isAnimated || false, isAvatar: true, isAiSticker: true, isLottie: false }
      }
      const msg = baileys.generateWAMessageFromContent(jid, content, { quoted: m, userJid: sock.user.id })
      await sock.relayMessage(jid, msg.message, { messageId: msg.key.id })
      await react('✅')
    } catch (e) {
      console.error('[sprem]', e.message)
      await react('❌')
      await reply(`❌ Gagal menambah atribut sticker.\n\n${e?.message || e}`)
    }
  }
}
