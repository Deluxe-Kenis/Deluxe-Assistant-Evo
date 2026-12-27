// Send reply bergaya (port dari Haimiya MD lib/reply.js). Ganti gaya: .setreply | gambar: .setreplyimg
//   v1 = kartu dokumen bergambar | v2 = native flow (tanpa gambar) | v3 = preview link bergambar | off = teks biasa
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import crypto from 'crypto'
import fs from 'fs'
import path from 'path'
import config from './config.js'
import _m55 from './thumb.js'
const { getThumb } = _m55

const STYLES = ['v1', 'v2', 'v3', 'off']
const ROOT = path.join(__dirname, '..')

const getStyle = () => {
  const s = String(config.get('replyStyle') || 'v1').toLowerCase()
  return STYLES.includes(s) ? s : 'v1'
}

let cache = { src: null, buf: null, at: 0 }
async function getImage() {
  const src = String(config.get('replyImage') || '').trim()
  if (!src) return getThumb() // belum diatur -> ikut thumbnail menu
  if (cache.src === src && Date.now() - cache.at < 10 * 60 * 1000) return cache.buf
  try {
    let buf
    if (/^https?:\/\//i.test(src)) {
      const r = await fetch(src, { signal: AbortSignal.timeout(15000) })
      if (!r.ok) throw new Error('HTTP ' + r.status)
      buf = Buffer.from(await r.arrayBuffer())
    } else buf = fs.readFileSync(path.resolve(ROOT, src))
    cache = { src, buf, at: Date.now() }
    return buf
  } catch (e) {
    console.warn('[reply] gambar gagal dimuat:', e.message)
    return getThumb()
  }
}
const clearCache = () => { cache = { src: null, buf: null, at: 0 } }

async function resize(buf, size) {
  return require('sharp')(buf).resize(size, size, { fit: 'cover' }).jpeg({ quality: 80 }).toBuffer()
}

async function send(sock, m, quoted, text, { mentions = [], command = '', platform = 'whatsapp' } = {}) {
  const body = String(text)
  const plain = () => sock.sendMessage(m.chat, { text: body, ...(mentions.length ? { mentions } : {}) }, { quoted })
  const style = getStyle()
  const uiPlain = [].concat(global.uiPlain || [])
  // mode .uimode rich/button punya tampilan sendiri
  if (platform !== 'whatsapp' || style === 'off' || uiPlain.includes(command) || require('./uimode').get() !== 'text') return plain()

  try {
    const bot = config.get('botName') || 'Bot'
    const ownerNum = String([].concat(config.get('owner') || [])[0] || '').replace(/\D/g, '')
    const saluran = config.get('idSaluran')
    const contextInfo = {
      mentionedJid: mentions,
      isForwarded: true,
      forwardingScore: 999,
      ...(ownerNum ? { businessMessageForwardInfo: { businessOwnerJid: `${ownerNum}@s.whatsapp.net` } } : {}),
      ...(saluran ? { forwardedNewsletterMessageInfo: { newsletterJid: saluran, newsletterName: config.get('namaSaluran') || bot, serverMessageId: 100 } } : {})
    }

    if (style === 'v1') {
      const img = await getImage()
      if (!img) return plain()
      return await sock.sendMessage(m.chat, {
        document: await resize(img, 300),
        mimetype: 'image/jpeg',
        fileName: `╼ ${bot}`,
        fileLength: 999000000000,
        pageCount: 100,
        jpegThumbnail: await resize(img, 120),
        caption: body,
        mentions,
        contextInfo
      }, { quoted })
    }

    // v2 & v3 lewat relayMessage, jadi credit ditambahkan manual
    const full = global.autoCredit === false ? body : require('./watermark').withCredit(body)
    const id = '3EB0' + crypto.randomBytes(8).toString('hex').toUpperCase()
    const fake = { participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast' }
    let message

    if (style === 'v2') {
      message = {
        interactiveMessage: {
          header: { title: '', hasMediaAttachment: false },
          body: { text: full },
          footer: { text: config.get('ownerName') || bot },
          nativeFlowMessage: { buttons: [{ name: 'inapp_signup', buttonParamsJson: '{}' }], messageParamsJson: '{}' },
          contextInfo: { ...contextInfo, ...fake, quotedMessage: { groupInviteMessage: { groupJid: '0@g.us', inviteCode: 'abdinr', caption: bot } } }
        }
      }
    } else {
      const img = await getImage()
      if (!img) return plain()
      const link = String(config.get('linkChannel') || '')
      const url = /^https?:\/\//i.test(link) ? link : 'https://whatsapp.com'
      let hq = {}
      try {
        const { prepareWAMessageMedia } = require('@whiskeysockets/baileys')
        const { imageMessage: i } = await prepareWAMessageMedia({ image: await resize(img, 512) }, { upload: sock.waUploadToServer, mediaTypeOverride: 'thumbnail-link' })
        hq = { thumbnailDirectPath: i.directPath, thumbnailSha256: i.fileSha256, thumbnailEncSha256: i.fileEncSha256, mediaKey: i.mediaKey, mediaKeyTimestamp: i.mediaKeyTimestamp, thumbnailWidth: 512, thumbnailHeight: 512 }
      } catch (e) { console.warn('[reply] thumbnail HD gagal:', e.message) }
      message = {
        extendedTextMessage: {
          text: `${url}\n\n${full}`,
          matchedText: url,
          title: bot,
          description: `Hola ${m.pushName || 'Usuario'}`,
          previewType: 1,
          jpegThumbnail: await resize(img, 256),
          ...(Object.keys(hq).length ? { faviconMMSMetadata: hq } : {}),
          contextInfo: { ...contextInfo, ...fake, quotedMessage: { contactMessage: { displayName: bot, vcard: `BEGIN:VCARD\nVERSION:3.0\nFN:${bot}\nEND:VCARD` } } }
        }
      }
    }
    await sock.relayMessage(m.chat, message, { messageId: id })
    return { key: { remoteJid: m.chat, fromMe: true, id }, message }
  } catch (e) {
    console.error('[reply] gaya ' + style + ' gagal, kirim teks:', e.message)
    return plain()
  }
}

const _exports = { send, getStyle, getImage, clearCache, STYLES }

export default _exports
export { _exports as 'module.exports' }
