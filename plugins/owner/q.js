// #q — responde al mensaje que RESPONDE a otro mensaje: el bot reenvía el contenido del mensaje respondido.
// La caché se instala mediante init(sock) (idempotente) para cuando WhatsApp no incluye el mensaje anidado.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { getContentType, normalizeMessageContent, downloadContentFromMessage } = require('@whiskeysockets/baileys')

const FIELD = { imageMessage: 'image', videoMessage: 'video', audioMessage: 'audio', stickerMessage: 'sticker', documentMessage: 'document' }
const TTL = 6 * 60 * 60 * 1000
const MAX = 3000
const cache = new Map() // id del mensaje -> { nested, at }
const hooked = new WeakSet()

function remember(raw) {
  try {
    const id = raw?.key?.id
    const msg = normalizeMessageContent(raw?.message)
    if (!id || !msg) return
    const nested = msg[getContentType(msg)]?.contextInfo?.quotedMessage
    if (!nested) return
    cache.set(id, { nested, at: Date.now() })
    if (cache.size > MAX) {
      const now = Date.now()
      for (const [k, v] of cache) if (now - v.at > TTL) cache.delete(k)
      while (cache.size > MAX) cache.delete(cache.keys().next().value)
    }
  } catch {}
}

export default {
  platform: 'whatsapp',
  name: 'q',
  category: 'owner',
  owner: true,
  desc: 'Obtener el contenido del mensaje respondido dentro del mensaje que respondes',

  init(sock) {
    if (!sock?.ev || hooked.has(sock)) return
    hooked.add(sock)
    sock.ev.on('messages.upsert', ({ messages }) => { for (const raw of messages || []) remember(raw) })
  },

  async run({ sock, m, reply }) {
    if (!m.quoted) return reply('Responde al mensaje del que quieres sacar el "mensaje respondido".')

    let nested = cache.get(m.quoted.id)?.nested
    if (!nested) {
      const qc = normalizeMessageContent(m.quoted.message) || {}
      nested = qc[getContentType(qc)]?.contextInfo?.quotedMessage
    }
    if (!nested) {
      return reply('No se encontró el contenido del mensaje respondido.\n\nPosible causa: el mensaje al que respondes no es una respuesta, o llegó antes de que el bot estuviera activo (la caché solo se llena desde que el bot corre).')
    }

    const normalized = normalizeMessageContent(nested)
    const type = getContentType(normalized)
    const field = FIELD[type]
    try {
      if (type === 'conversation' || type === 'extendedTextMessage') {
        const text = normalized.conversation || normalized.extendedTextMessage?.text
        if (!text) return reply('❌ El contenido del mensaje está vacío / no se puede leer.')
        return await sock.sendMessage(m.chat, { text }, { quoted: m.msg })
      }
      if (field) {
        const content = normalized[type]
        const chunks = []
        for await (const c of await downloadContentFromMessage(content, field)) chunks.push(c)
        const opts = { [field]: Buffer.concat(chunks) }
        if (content?.mimetype) opts.mimetype = content.mimetype
        if (content?.caption) opts.caption = content.caption
        if (field === 'audio') opts.ptt = !!content?.ptt
        if (field === 'video') opts.gifPlayback = !!content?.gifPlayback
        if (field === 'document') opts.fileName = content?.fileName || `file-${Date.now()}`
        return await sock.sendMessage(m.chat, opts, { quoted: m.msg })
      }
      return await sock.relayMessage(m.chat, normalized, { messageId: 'QQ' + Date.now() })
    } catch (e) {
      console.error('[q]', e)
      return reply(`❌ No se pudo obtener el mensaje: ${e.message}`)
    }
  }
}
