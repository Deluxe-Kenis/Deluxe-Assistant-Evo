// Pengirim kartu HTML (rich response) untuk plugin ytplay / pinz / ascii.
// Kartu statis: semua data ditanam di HTML (sandbox WA memblokir jaringan).
// Auto-render tanpa tombol "Unduh" ditangani lib/hm/richfix.js pada sock.relayMessage.
import crypto from 'crypto'

const BOT_JID = '867051314767696@bot'
const CAPABILITIES = [34, 58, 29, 1, 67, 60, 55, 8]

function buildPayload(html, title = 'Card', quotedMsg = null, chat = '') {
  const k = quotedMsg?.key
  const qCtx = k && quotedMsg.message
    ? { stanzaId: k.id, participant: k.participant || k.remoteJid, remoteJid: chat || k.remoteJid, quotedMessage: quotedMsg.message }
    : {}
  return {
    messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2, botMetadata: { capabilityMetadata: { capabilities: CAPABILITIES } } },
    botForwardedMessage: { message: { richResponseMessage: {
      messageType: 1,
      submessages: [{ messageType: 2, messageText: title }],
      unifiedResponse: { data: Buffer.from(JSON.stringify({
        response_id: crypto.randomUUID(),
        sections: [{ view_model: { primitive: { __typename: 'GenAIaeacdsnwHtmlPrimitive', payload: html, trusted_sources: [] }, __typename: 'GenAISingleLayoutViewModel' } }]
      })).toString('base64') },
      contextInfo: { forwardingScore: 1, isForwarded: true, forwardedAiBotMessageInfo: { botJid: BOT_JID }, forwardOrigin: 4, ...qCtx }
    } } }
  }
}

// m = ctx.m (punya .chat dan .msg). Melempar error kalau relay gagal.
async function sendHtmlCard(sock, m, html, title = 'Card') {
  await sock.relayMessage(m.chat, buildPayload(html, title, m.msg, m.chat), {})
}

const _exports = { sendHtmlCard, buildPayload }

export default _exports
export { _exports as 'module.exports' }
