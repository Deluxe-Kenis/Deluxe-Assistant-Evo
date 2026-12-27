// Convierte el mensaje crudo de Baileys en el objeto m
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { getContentType, normalizeMessageContent, jidNormalizedUser, downloadMediaMessage } = require('@whiskeysockets/baileys')

// respuesta de botón/lista native flow -> id de comando
function flowId(content) {
  try { return JSON.parse(content.interactiveResponseMessage.nativeFlowResponseMessage.paramsJson).id || '' } catch { return '' }
}

function textOf(content, type) {
  return (
    flowId(content) ||
    content.conversation ||
    content[type]?.text ||
    content[type]?.caption ||
    content.buttonsResponseMessage?.selectedButtonId ||
    content.listResponseMessage?.singleSelectReply?.selectedRowId ||
    content.templateButtonReplyMessage?.selectedId ||
    ''
  )
}

function serialize(sock, msg) {
  const key = msg.key
  const chat = key.remoteJid
  const isGroup = chat.endsWith('@g.us')
  const content = normalizeMessageContent(msg.message) || {}
  const type = getContentType(content)
  const rawSender = key.fromMe ? sock.user.id : isGroup ? key.participant || msg.participant : chat
  const sender = jidNormalizedUser(rawSender || chat)

  const m = {
    msg, key, chat, isGroup, type, sender,
    message: msg.message, // para que { quoted: m } sea válido en Baileys (necesita .key + .message)
    altIds: [key.participantPn, key.participantAlt, key.remoteJidAlt].filter(Boolean),
    fromMe: !!key.fromMe,
    pushName: msg.pushName || '',
    text: textOf(content, type),
    isImage: type === 'imageMessage',
    quoted: null,
    contextInfo: null,
    download: () => downloadMediaMessage(msg, 'buffer', {})
  }

  const ci = typeof content[type] === 'object' ? content[type]?.contextInfo : null
  m.contextInfo = ci || null
  if (ci?.quotedMessage) {
    const qc = normalizeMessageContent(ci.quotedMessage) || {}
    const qt = getContentType(qc)
    const qkey = { remoteJid: chat, id: ci.stanzaId, participant: ci.participant, fromMe: false }
    m.quoted = {
      key: qkey, id: ci.stanzaId, message: ci.quotedMessage, type: qt, sender: ci.participant ? jidNormalizedUser(ci.participant) : '',
      text: textOf(qc, qt),
      download: () => downloadMediaMessage({ key: qkey, message: ci.quotedMessage }, 'buffer', {})
    }
  }
  return m
}

export { serialize }
