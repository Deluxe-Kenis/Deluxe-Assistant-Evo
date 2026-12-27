// Penerima pesan masuk
import handler from '../handler.js'

const seen = new Set()             // dedupe pesan (Baileys bisa mengirim ulang setelah reconnect)
function isDup(id) {
  if (!id) return false
  if (seen.has(id)) return true
  seen.add(id)
  if (seen.size > 3000) for (const k of [...seen].slice(0, 1000)) seen.delete(k)
  return false
}
export function listen(sock) {
  sock.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return
    for (const msg of messages) {
      // .antiswgc debug: catat pesan grup mentah, sebelum ada yang disaring
      if (global.swgcDebug && msg.key?.remoteJid?.endsWith('@g.us')) console.log('[grup:mentah]', 'stub=' + (msg.messageStubType ?? '-'), 'keys=' + Object.keys(msg.message || {}).join(','))
      if (isDup(msg.key?.id)) continue
      if (msg.messageTimestamp && Date.now() / 1000 - Number(msg.messageTimestamp) > 120) continue // pesan basi (backlog setelah offline) dilewati
      if (!msg.message || msg.key.remoteJid === 'status@broadcast' || (msg.message.protocolMessage && ![25, 'STATUS_MENTION_MESSAGE'].includes(msg.message.protocolMessage.type))) continue
      handler(sock, msg).catch((e) => console.error('[handler]', e))
    }
  })
}
