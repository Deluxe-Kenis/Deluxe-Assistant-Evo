// Penyesuai lib/wabutton.js untuk HAIMIYA MD. File asli Fauzan tidak diubah.
// Menambah bungkus viewOnceMessage (sama seperti lib/flowbtn.js) dan node bot di chat pribadi.
import * as baileys from '@whiskeysockets/baileys'
import wa from './wabutton.js'

function adapt(sock) {
  return {
    user: sock.user,
    waUploadToServer: sock.waUploadToServer,
    relayMessage(jid, message, opts = {}) {
      const { messageContextInfo = {}, ...inner } = message
      const wrapped = { viewOnceMessage: { message: {
        messageContextInfo: { ...messageContextInfo, deviceListMetadata: {}, deviceListMetadataVersion: 2 },
        ...inner
      } } }
      const nodes = [...(opts.additionalNodes || [])]
      if (wa.isPrivateChatJid(jid)) nodes.push({ tag: 'bot', attrs: { biz_bot: '1' } })
      return sock.relayMessage(jid, wrapped, { ...opts, additionalNodes: nodes })
    }
  }
}

const send = (fn) => (sock, jid, options = {}) => fn(adapt(sock), jid, { footer: global.credit || 'Kureza', ...options, baileys })

export const sendQuickReply = send(wa.sendQuickReply)
export const sendListMenu = send(wa.sendListMenu)
export const sendCtaUrl = send(wa.sendCtaUrl)
export const sendCtaCopy = send(wa.sendCtaCopy)
export const sendCarousel = send(wa.sendCarousel)
export const sendStartChatting = send(wa.sendStartChatting)
export const sendInteractive = send(wa.sendInteractive)
