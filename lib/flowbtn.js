// Pengirim tombol interaktif yang BISA DIPENCET.
// Masalah lama: tombol dikirim sebagai buttonsMessage (format legacy + nativeFlowInfo). WhatsApp modern
// menampilkannya tapi klik tidak terkirim / list tidak terbuka; selectedButtonId juga bisa jadi "quick_reply".
// Perbaikan: semua payload buttonsMessage diubah otomatis jadi interactiveMessage + nativeFlowMessage
// (dibungkus viewOnceMessage + messageContextInfo, plus node <biz> native_flow). Klik kembali sebagai
// interactiveResponseMessage -> sudah dibaca handler.js (flowId) sebagai id perintah.
// Dipakai oleh: lib/menustyle.js (relay), lib/uibutton.js, lib/jjam/ui.js. Gagal kirim -> pemanggil punya fallback teks.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)

const BIZ = [{ tag: 'biz', attrs: {}, content: [{ tag: 'interactive', attrs: { type: 'native_flow', v: '1' },
  content: [{ tag: 'native_flow', attrs: { v: '9', name: 'mixed' } }] }] }]

const str = (v) => (typeof v === 'string' ? v : JSON.stringify(v ?? {}))

// tombol bentuk apa pun -> { name, buttonParamsJson }
function nativeButtons(list) {
  return (list || []).map((b) => {
    if (b && b.name && b.buttonParamsJson !== undefined) return { name: b.name, buttonParamsJson: str(b.buttonParamsJson) }
    const nf = b && b.nativeFlowInfo
    if (nf && nf.name) return { name: nf.name, buttonParamsJson: str(nf.paramsJson) }
    return { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: (b && b.buttonText && b.buttonText.displayText) || 'Tombol', id: (b && b.buttonId) || '' }) }
  })
}

// header buttonsMessage -> header interactiveMessage
async function headerOf(sock, bm) {
  if (bm.imageMessage) return { hasMediaAttachment: true, imageMessage: bm.imageMessage }
  if (bm.videoMessage) return { hasMediaAttachment: true, videoMessage: bm.videoMessage }
  if (bm.documentMessage) return { hasMediaAttachment: true, documentMessage: bm.documentMessage }
  if (bm.locationMessage) {
    const l = bm.locationMessage
    if (l.jpegThumbnail && l.jpegThumbnail.length && sock && sock.waUploadToServer) {
      try { // kartu lokasi tidak didukung di interactive -> pakai thumbnail-nya sebagai gambar header
        const baileys = require('@whiskeysockets/baileys')
        const up = await baileys.prepareWAMessageMedia({ image: l.jpegThumbnail }, { upload: sock.waUploadToServer })
        return { hasMediaAttachment: true, imageMessage: up.imageMessage }
      } catch {}
    }
    return { title: l.name || '', subtitle: l.address || '', hasMediaAttachment: false }
  }
  return { title: '', hasMediaAttachment: false }
}

// { buttonsMessage } -> { interactiveMessage }; payload lain dikembalikan apa adanya
async function convert(sock, content) {
  const bm = content && content.buttonsMessage
  if (!bm) return content
  const it = {
    header: await headerOf(sock, bm),
    body: { text: String(bm.contentText || ' ') },
    nativeFlowMessage: { buttons: nativeButtons(bm.buttons), messageParamsJson: '{}' }
  }
  if (bm.footerText) it.footer = { text: String(bm.footerText) }
  if (bm.contextInfo) it.contextInfo = bm.contextInfo
  return { interactiveMessage: it }
}

async function relay(sock, jid, content, opts = {}) {
  const baileys = require('@whiskeysockets/baileys')
  const payload = await convert(sock, content)
  const msg = baileys.generateWAMessageFromContent(jid, payload, { userJid: sock.user && sock.user.id, quoted: opts.quoted })
  const inner = msg.message
  const flow = !!(inner && inner.interactiveMessage)
  const message = flow
    ? { viewOnceMessage: { message: { messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 }, ...inner } } }
    : inner
  await sock.relayMessage(jid, message, { messageId: msg.key.id, ...(flow ? { additionalNodes: BIZ } : {}) })
  return msg
}

const _exports = { relay, convert, nativeButtons, BIZ }

export default _exports
export { _exports as 'module.exports' }
