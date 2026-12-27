// Ambil media dari pesan yang di-reply, atau dari pesan perintah itu sendiri (caption).
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { normalizeMessageContent } = require('@whiskeysockets/baileys')
const audioSticker = require('./audiosticker')

const KINDS = { imageMessage: 'image', videoMessage: 'video', stickerMessage: 'sticker', documentMessage: 'document' }

function read(message, type, download) {
  const node = (normalizeMessageContent(message) || {})[type]
  if (!node || !KINDS[type]) return null
  const mime = String(node.mimetype || '').toLowerCase()
  let kind = KINDS[type]
  if (kind === 'document') kind = mime.startsWith('image/') ? 'image' : mime.startsWith('video/') ? 'video' : 'document'
  return { kind, mime, seconds: Number(node.seconds || 0), size: Number(node.fileLength || 0), animated: !!node.isAnimated, download }
}

function mediaOf(m) {
  const source = m.quoted || { message: m.msg.message, id: m.key.id }
  const st = audioSticker.parts(source.message)
  if (st) {
    const audio = st.audio || audioSticker.recall(source.id)
    return {
      kind: 'sticker', mime: 'image/webp', seconds: 0, size: Number(st.sticker.fileLength || 0), animated: !!st.sticker.isAnimated,
      // stiker biasa pakai download bawaan; stiker bersuara terbungkus, jadi diambil dari isinya
      download: (m.quoted ? m.quoted.type : m.type) === 'stickerMessage'
        ? (m.quoted ? m.quoted.download : m.download)
        : () => audioSticker.fetch(st.sticker, 'sticker'),
      audio: audio ? () => audioSticker.fetch(audio, 'audio') : null
    }
  }
  if (m.quoted) return read(m.quoted.message, m.quoted.type, m.quoted.download)
  return read(m.msg.message, m.type, m.download)
}

const _exports = { mediaOf }

export default _exports
export { _exports as 'module.exports' }
