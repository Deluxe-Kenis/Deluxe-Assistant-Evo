/*
 * Plugin   : rvo — buka pesan View-Once (sekali lihat)
 * Credit   : kurezaproject
 * Original : logika dasar oleh PutraMods Officiall / Vyn Group
 * Pakai    : reply pesan View-Once dengan .rvo   (alias: .readvo .vo .readviewonce)
 *            .cantik / .ganteng -> hasil dikirim ke DM owner (khusus owner)
 * Catatan  : hanya bisa membuka pesan yang MASUK saat bot sedang online
 *            (disimpan sementara di memori). Pesan sebelum bot nyala tidak bisa.
 */

import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import crypto from 'node:crypto'
const baileys = require('@whiskeysockets/baileys')
const config = require('../../lib/config')
const { digits } = require('../../lib/util')

const {
  proto, extractMessageContent, normalizeMessageContent,
  downloadContentFromMessage, downloadMediaMessage
} = baileys

const STORE_LIMIT = 3000
const RECENT_LIMIT = 400
const SECRET_ALIASES = new Set(['cantik', 'ganteng'])
const VIEW_ONCE_KEYS = new Set(['viewOnceMessage', 'viewOnceMessageV2', 'viewOnceMessageV2Extension'])
const CONTAINER_KEYS = new Set(['ephemeralMessage', 'documentWithCaptionMessage', 'deviceSentMessage', 'editedMessage', 'associatedChildMessage'])
const MEDIA_TYPE_MAP = {
  imageMessage: 'image',
  videoMessage: 'video',
  ptvMessage: 'video',
  audioMessage: 'audio',
  stickerMessage: 'sticker',
  documentMessage: 'document'
}

const silentLogger = {
  level: 'silent', info() {}, error() {}, warn() {}, debug() {}, trace() {},
  child() { return silentLogger }
}

// State disimpan di globalThis supaya tetap ada saat plugin di-hot-reload.
const G = globalThis
const rvoStore = (G.__rvoMessageStore ||= new Map())
const rvoHashStore = (G.__rvoHashStore ||= new Map())
const rvoThumbStore = (G.__rvoThumbStore ||= new Map())
const rvoRecentList = (G.__rvoRecentList ||= [])
const boundSockets = (G.__rvoBoundSocketsV5 ||= new WeakSet())

function toBuffer(val) {
  if (!val) return undefined
  if (Buffer.isBuffer(val)) return val
  if (val instanceof Uint8Array) return Buffer.from(val)
  if (typeof val === 'string') {
    try { return Buffer.from(val, 'base64') } catch { return undefined }
  }
  if (val?.type === 'Buffer' && Array.isArray(val.data)) return Buffer.from(val.data)
  if (typeof val === 'object') {
    const keys = Object.keys(val)
    if (keys.length > 0 && keys.every((k) => /^\d+$/.test(k))) {
      return Buffer.from(keys.sort((a, b) => Number(a) - Number(b)).map((k) => Number(val[k])))
    }
  }
  return undefined
}

function hashBuffer(buf) {
  const b = toBuffer(buf)
  if (!b || !b.length) return ''
  return crypto.createHash('sha1').update(b).digest('hex')
}

function cloneProtoValue(val, depth = 0) {
  if (!val || typeof val !== 'object' || depth > 12) return val
  if (Buffer.isBuffer(val)) return Buffer.from(val)
  if (val instanceof Uint8Array) return Buffer.from(val)
  if (Array.isArray(val)) return val.map((v) => cloneProtoValue(v, depth + 1))
  const out = {}
  for (const k of Object.keys(val)) {
    if (k.startsWith('$') || k === '__rvoRaw') continue
    out[k] = cloneProtoValue(val[k], depth + 1)
  }
  return out
}

function normalizeNode(raw) {
  if (!raw || typeof raw !== 'object') return raw
  if (typeof normalizeMessageContent === 'function') return normalizeMessageContent(raw) || raw
  return raw
}

// normalizeMessageContent bawaan Baileys sudah MEMBUKA pembungkus viewOnceMessage/V2/V2Extension,
// jadi setelah normalisasi penanda pembungkusnya hilang. Pesan sekali-lihat yang hanya bertanda lewat
// pembungkus (inner tanpa field viewOnce) dulu salah dibaca "bukan View-Once". Cek pembungkus di node mentah.
function hasViewOnceWrapper(raw) {
  let cur = raw
  for (let depth = 0; cur && typeof cur === 'object' && depth < 10; depth++) {
    if (Object.keys(cur).some((k) => VIEW_ONCE_KEYS.has(k) && cur[k]?.message)) return true
    const wrapKey = Object.keys(cur).find((k) => CONTAINER_KEYS.has(k) && cur[k]?.message)
    if (!wrapKey) return false
    cur = cur[wrapKey].message
  }
  return false
}

// Bongkar pembungkus (viewOnce/ephemeral/dll) -> { content, type, body, isViewOnce, hasKeys }
function unwrapViewOncePayload(rawMessage) {
  const base = rawMessage?.__rvoRaw || rawMessage
  let cur = normalizeNode(base)
  let isViewOnce = hasViewOnceWrapper(base)
  const wrappers = []
  for (let depth = 0; cur && typeof cur === 'object' && depth < 10; depth++) {
    const voKey = Object.keys(cur).find((k) => VIEW_ONCE_KEYS.has(k))
    if (voKey && cur[voKey]?.message) {
      isViewOnce = true
      wrappers.push(voKey)
      cur = normalizeNode(cur[voKey].message)
      continue
    }
    const wrapKey = Object.keys(cur).find((k) => CONTAINER_KEYS.has(k))
    if (wrapKey && cur[wrapKey]?.message) {
      cur = normalizeNode(cur[wrapKey].message)
      continue
    }
    break
  }
  const extracted = typeof extractMessageContent === 'function' ? extractMessageContent(cur) || cur : cur
  if (!extracted || typeof extracted !== 'object') {
    return { content: null, type: null, body: null, isViewOnce, wrappers, hasKeys: false }
  }
  if (typeof extracted.conversation === 'string') {
    return { content: extracted, type: 'conversation', body: extracted.conversation, isViewOnce, wrappers, hasKeys: true }
  }
  const type = Object.keys(extracted).find(
    (k) => k.endsWith('Message') && k !== 'senderKeyDistributionMessage' && k !== 'messageContextInfo'
  ) || null
  const body = type ? extracted[type] : null
  if (body && typeof body === 'object' && body.viewOnce === true) isViewOnce = true
  const hasKeys = Boolean(body && typeof body === 'object' && body.mediaKey && (body.directPath || body.url))
  return { content: extracted, type, body, isViewOnce, wrappers, hasKeys }
}

function saveRawMessage(id, key, message, timestamp = 0) {
  if (!message || typeof message !== 'object') return
  const sourceMsg = message.__rvoRaw || message
  const probe = unwrapViewOncePayload(sourceMsg)
  if (!probe.isViewOnce && !probe.hasKeys) return
  const cloned = cloneProtoValue(sourceMsg)
  const parsed = unwrapViewOncePayload(cloned)
  const existing = id ? rvoStore.get(id) : null
  if (existing) {
    const existingParsed = unwrapViewOncePayload(existing.message)
    if (existingParsed.hasKeys && !parsed.hasKeys) return
  }
  const record = {
    id: id || key?.id || null,
    key: key ? cloneProtoValue(key) : id ? { id } : null,
    message: cloned,
    parsedType: parsed.type,
    isViewOnce: parsed.isViewOnce,
    hasKeys: parsed.hasKeys,
    messageTimestamp: Number(timestamp || Math.floor(Date.now() / 1000))
  }
  if (id) {
    rvoStore.set(id, record)
    if (rvoStore.size > STORE_LIMIT) rvoStore.delete(rvoStore.keys().next().value)
  }
  if (parsed.hasKeys) {
    const shaBuf = toBuffer(parsed.body?.fileSha256)
    if (shaBuf?.length) {
      rvoHashStore.set(shaBuf.toString('hex'), record)
      if (rvoHashStore.size > STORE_LIMIT) rvoHashStore.delete(rvoHashStore.keys().next().value)
    }
    const thumbHash = hashBuffer(parsed.body?.jpegThumbnail)
    if (thumbHash) {
      rvoThumbStore.set(thumbHash, record)
      if (rvoThumbStore.size > STORE_LIMIT) rvoThumbStore.delete(rvoThumbStore.keys().next().value)
    }
    rvoRecentList.push(record)
    if (rvoRecentList.length > RECENT_LIMIT) rvoRecentList.shift()
  }
}

// Hook ini diganti setiap plugin di-reload; listener di socket selalu memanggil versi terbaru.
G.__rvoHooksV5 = {
  onClientPayload(message) {
    if (config.get('rvoAndroidPlatform') === false) return
    if (!message?.userAgent || message.devicePairingData) return
    const androidPlatform = proto?.ClientPayload?.UserAgent?.Platform?.ANDROID ?? 0
    message.userAgent.platform = androidPlatform
    message.userAgent.osVersion = message.userAgent.osVersion || '13'
    if ('webInfo' in message) delete message.webInfo
  },
  onProtoDecode(decoded) {
    if (!decoded || typeof decoded !== 'object') return
    const parsed = unwrapViewOncePayload(decoded)
    if (parsed.type && (parsed.isViewOnce || parsed.hasKeys)) {
      const snap = cloneProtoValue(decoded)
      try {
        Object.defineProperty(decoded, '__rvoRaw', { value: snap, enumerable: false, configurable: true })
      } catch {}
      if (parsed.hasKeys) saveRawMessage(null, null, snap)
    }
  },
  onUpsert(payload) {
    const messages = payload?.messages
    if (!Array.isArray(messages)) return
    for (const msg of messages) {
      if (msg?.message) saveRawMessage(msg.key?.id, msg.key, msg.message, msg.messageTimestamp)
    }
  },
  onUpdate(updates) {
    if (!Array.isArray(updates)) return
    for (const item of updates) {
      const id = item?.key?.id
      const updatedMsg = item?.update?.message
      if (id && updatedMsg && typeof updatedMsg === 'object') saveRawMessage(id, item.key, updatedMsg)
    }
  }
}

function installGlobalPatches() {
  try {
    const CP = proto?.ClientPayload
    if (CP && !CP.__rvoV5Patched && typeof CP.encode === 'function') {
      const origEncode = CP.encode
      CP.encode = function (message, writer) {
        try { G.__rvoHooksV5?.onClientPayload?.(message) } catch {}
        return origEncode.call(this, message, writer)
      }
      CP.__rvoV5Patched = true
    }
  } catch {}
  try {
    const M = proto?.Message
    if (M && !M.__rvoV5DecodePatched && typeof M.decode === 'function') {
      const origDecode = M.decode
      M.decode = function (...args) {
        const decoded = origDecode.apply(this, args)
        try { G.__rvoHooksV5?.onProtoDecode?.(decoded) } catch {}
        return decoded
      }
      M.__rvoV5DecodePatched = true
    }
  } catch {}
}

function attachSocketHooks(client) {
  installGlobalPatches()
  if (!client || typeof client !== 'object' || !client.ev) return
  if (boundSockets.has(client)) return
  boundSockets.add(client)
  const upsertHandler = (payload) => G.__rvoHooksV5?.onUpsert?.(payload)
  const updateHandler = (updates) => G.__rvoHooksV5?.onUpdate?.(updates)
  if (typeof client.ev.prependListener === 'function') {
    client.ev.prependListener('messages.upsert', upsertHandler)
    client.ev.prependListener('messages.update', updateHandler)
  } else {
    client.ev.on('messages.upsert', upsertHandler)
    client.ev.on('messages.update', updateHandler)
  }
}

installGlobalPatches() // wajib sebelum socket dibuat (index.js me-require loader lebih dulu)

function findDeepContextInfo(obj, visited = new Set(), depth = 0) {
  if (!obj || typeof obj !== 'object' || depth > 8 || visited.has(obj)) return null
  visited.add(obj)
  if (obj.contextInfo && typeof obj.contextInfo === 'object' && (obj.contextInfo.stanzaId || obj.contextInfo.quotedMessage)) {
    return obj.contextInfo
  }
  for (const k of Object.keys(obj)) {
    if (k.startsWith('$') || k === 'quoted' || k === 'conn' || k === 'sock') continue
    const val = obj[k]
    if (val && typeof val === 'object') {
      const found = findDeepContextInfo(val, visited, depth + 1)
      if (found) return found
    }
  }
  return null
}

const extractContextInfo = (m) => m?.contextInfo || findDeepContextInfo(m?.msg?.message) || null
const getStanzaId = (m, info) => m?.quoted?.id || m?.quoted?.key?.id || info?.stanzaId || ''

function prepareMediaForDecrypt(mediaObj) {
  const clean = { ...mediaObj }
  const mediaKey = toBuffer(mediaObj.mediaKey)
  const fileEncSha256 = toBuffer(mediaObj.fileEncSha256)
  const fileSha256 = toBuffer(mediaObj.fileSha256)
  if (mediaKey) clean.mediaKey = mediaKey
  if (fileEncSha256) clean.fileEncSha256 = fileEncSha256
  if (fileSha256) clean.fileSha256 = fileSha256
  return clean
}

async function attemptDownloadOnce(cleanNode, hkdfType, targetProtoKey, msgKey, client) {
  try {
    const stream = await downloadContentFromMessage(cleanNode, hkdfType)
    const chunks = []
    for await (const chunk of stream) chunks.push(chunk)
    const buf = Buffer.concat(chunks)
    if (buf.length > 0) return buf
  } catch {}
  const syntheticMsg = {
    key: msgKey || { remoteJid: 'status@broadcast', id: 'rvo', fromMe: false },
    message: { [targetProtoKey]: cleanNode }
  }
  const buf = await downloadMediaMessage(syntheticMsg, 'buffer', {}, {
    logger: silentLogger,
    reuploadRequest: client?.updateMediaMessage
  })
  if (Buffer.isBuffer(buf) && buf.length > 0) return buf
  throw new Error('Buffer hasil dekripsi kosong.')
}

async function decryptMediaBuffer(mediaObj, msgType, msgKey, client) {
  const hkdfType = MEDIA_TYPE_MAP[msgType]
  if (!hkdfType) throw new Error(`Tipe media tidak didukung: ${msgType}`)
  const targetProtoKey = msgType === 'ptvMessage' ? 'videoMessage' : msgType
  const cleanNode = prepareMediaForDecrypt(mediaObj)
  try {
    return await attemptDownloadOnce(cleanNode, hkdfType, targetProtoKey, msgKey, client)
  } catch (firstErr) {
    if (typeof client?.updateMediaMessage === 'function' && msgKey?.id) {
      try {
        const refreshed = await client.updateMediaMessage({ key: msgKey, message: { [targetProtoKey]: cleanNode } })
        const refreshedBody = refreshed?.message?.[targetProtoKey]
        if (refreshedBody) {
          return await attemptDownloadOnce(prepareMediaForDecrypt(refreshedBody), hkdfType, targetProtoKey, msgKey, client)
        }
      } catch {}
    }
    throw firstErr
  }
}

// Kumpulkan semua kemungkinan sumber pesan asli (yang punya mediaKey), urut dari paling bisa dipercaya.
function collectCandidateSources(m, info, stanzaId) {
  const sources = []
  const seen = new Set()
  const pushSource = (label, msgObj, keyObj = null) => {
    if (!msgObj || typeof msgObj !== 'object') return
    const rawContainer = msgObj.message ? msgObj.message : msgObj
    const effectiveKey = keyObj || msgObj.key || null
    if (rawContainer?.__rvoRaw && !seen.has(rawContainer.__rvoRaw)) {
      seen.add(rawContainer.__rvoRaw)
      sources.push({ label: `${label}:ProtoRaw`, message: rawContainer.__rvoRaw, key: effectiveKey })
    }
    if (rawContainer && typeof rawContainer === 'object' && !seen.has(rawContainer)) {
      seen.add(rawContainer)
      sources.push({ label, message: rawContainer, key: effectiveKey })
    }
  }

  if (stanzaId) {
    const memCached = rvoStore.get(stanzaId)
    if (memCached) pushSource('RawUpsertStore', memCached.message, memCached.key)
  }

  const quotePreviews = [info?.quotedMessage, m?.quoted?.message].filter(Boolean)
  let quotedType = null
  for (const qp of quotePreviews) {
    const p = unwrapViewOncePayload(qp)
    if (p.type && !quotedType) quotedType = p.type
    const shaBuf = toBuffer(p.body?.fileSha256)
    if (shaBuf?.length) {
      const byHash = rvoHashStore.get(shaBuf.toString('hex'))
      if (byHash) pushSource('ProtoHashStore', byHash.message, byHash.key)
    }
    const tHash = hashBuffer(p.body?.jpegThumbnail)
    if (tHash) {
      const byThumb = rvoThumbStore.get(tHash)
      if (byThumb) pushSource('ThumbHashStore', byThumb.message, byThumb.key)
    }
  }
  // Cadangan terakhir: view-once terbaru di chat ini dengan tipe yang sama.
  // Dulu rekaman TANPA key (dari decode proto) ikut lolos untuk chat mana pun -> bot membuka gambar orang lain.
  // Sekarang: hanya dipakai bila belum ada sumber yang cocok pasti (stanzaId/hash/thumbnail), key-nya HARUS chat ini,
  // dan kalau preview pesan yang di-reply punya sha256/thumbnail, isinya harus sama.
  if (quotedType && !sources.length) {
    const quoted = quotePreviews.map((q) => unwrapViewOncePayload(q).body).find(Boolean)
    const wantSha = toBuffer(quoted?.fileSha256)?.toString('hex') || ''
    const wantThumb = hashBuffer(quoted?.jpegThumbnail)
    for (let i = rvoRecentList.length - 1; i >= 0; i--) {
      const rec = rvoRecentList[i]
      if (rec.parsedType !== quotedType || !rec.hasKeys) continue
      if (!(rec.key?.remoteJid === m.chat || rec.id === stanzaId)) continue
      const rb = unwrapViewOncePayload(rec.message).body
      const recSha = toBuffer(rb?.fileSha256)?.toString('hex') || ''
      const recThumb = hashBuffer(rb?.jpegThumbnail)
      if (wantSha && recSha && wantSha !== recSha) continue
      if (wantThumb && recThumb && wantThumb !== recThumb) continue
      pushSource('RecentProtoBuffer', rec.message, rec.key)
      break
    }
  }
  if (info?.quotedMessage) pushSource('ContextQuoted', info.quotedMessage, m?.quoted?.key)
  if (m?.quoted?.message) pushSource('QuotedMessage', m.quoted.message, m.quoted.key)
  return sources
}

async function run(ctx) {
  const { sock, m, command, prefix, reply, isOwner, mess } = ctx
  attachSocketHooks(sock)

  const sendToOwner = SECRET_ALIASES.has(command)
  if (sendToOwner && !isOwner) return reply(mess.owner)
  let destination = m.chat
  if (sendToOwner) {
    const ownerNum = digits([].concat(config.get('owner') || [])[0])
    if (!ownerNum) return reply('Nomor owner belum diisi di settings.js.')
    destination = `${ownerNum}@s.whatsapp.net`
  }
  const sendOptions = destination === m.chat ? { quoted: m.msg } : {}

  const info = extractContextInfo(m)
  const stanzaId = getStanzaId(m, info)
  if (!m.quoted && !info?.quotedMessage) {
    return reply(`Cara pakai:\n*${prefix}${command}* reply pesan View-Once-nya`)
  }

  const candidates = collectCandidateSources(m, info, stanzaId)
  const parsedCandidates = candidates.map((src) => ({ ...src, parsed: unwrapViewOncePayload(src.message) }))
  const hasAnyViewOnceFlag = parsedCandidates.some((x) => x.parsed.isViewOnce)
  const validItems = parsedCandidates.filter((x) => x.parsed.type)
  if (!validItems.length) return reply('Payload View-Once kosong, kirim ulang pesan sekali lihat yang baru.')
  if (!hasAnyViewOnceFlag) return reply('Pesan itu bukan *View-Once!*')

  const keyedMediaItems = validItems.filter((x) => x.parsed.type in MEDIA_TYPE_MAP && x.parsed.hasKeys)
  const unkeyedMediaItems = validItems.filter((x) => x.parsed.type in MEDIA_TYPE_MAP && !x.parsed.hasKeys)
  const nonMediaItems = validItems.filter((x) => !(x.parsed.type in MEDIA_TYPE_MAP))
  let lastError = null

  for (const item of keyedMediaItems) {
    const { type, body } = item.parsed
    try {
      const buffer = await decryptMediaBuffer(body, type, item.key, sock)
      const caption = body.caption || ''
      const payload =
        type === 'imageMessage' ? { image: buffer, caption }
        : type === 'ptvMessage' ? { video: buffer, ptv: true, mimetype: body.mimetype || 'video/mp4' }
        : type === 'videoMessage' ? { video: buffer, caption, mimetype: body.mimetype || 'video/mp4' }
        : type === 'audioMessage' ? { audio: buffer, mimetype: body.mimetype || 'audio/ogg; codecs=opus', ptt: Boolean(body.ptt) }
        : type === 'stickerMessage' ? { sticker: buffer }
        : { document: buffer, mimetype: body.mimetype || 'application/octet-stream', fileName: body.fileName || `viewonce-${Date.now()}`, caption }
      return await sock.sendMessage(destination, payload, sendOptions)
    } catch (err) {
      lastError = err
    }
  }

  if (!keyedMediaItems.length && !unkeyedMediaItems.length) {
    for (const item of nonMediaItems) {
      const { type, body, content, wrappers } = item.parsed
      if (type === 'conversation' || type === 'extendedTextMessage') {
        const textVal = type === 'conversation' ? body : body?.text || body?.caption || ''
        if (!textVal) continue
        return await sock.sendMessage(destination, { text: `*View-Once (${wrappers[0] || 'Text'})*\n\n${textVal}` }, sendOptions)
      }
      if (content && typeof content === 'object') {
        try {
          const cloned = JSON.parse(JSON.stringify(content))
          if (cloned[type] && typeof cloned[type] === 'object') delete cloned[type].viewOnce
          return await sock.relayMessage(destination, cloned, {})
        } catch (err) {
          lastError = err
        }
      }
    }
  }

  if (!keyedMediaItems.length && unkeyedMediaItems.length) {
    const checked = validItems.map((x) => `${x.label}(keys:${x.parsed.hasKeys ? 'yes' : 'no'})`).join(', ')
    lastError = new Error(
      `Pesan asli belum terekam di store saat dikirim (stanzaId: ${stanzaId || 'none'}, inStore: ${stanzaId ? rvoStore.has(stanzaId) : false}, sumber: ${checked}). ` +
      `Kirim pesan View-Once BARU sekarang lalu reply dengan ${prefix}${command}.`
    )
  }

  const thumbCandidate = validItems.find((x) => x.parsed.body?.jpegThumbnail)?.parsed.body?.jpegThumbnail
  const thumbBuf = toBuffer(thumbCandidate)
  if (thumbBuf?.length) {
    return await sock.sendMessage(destination, {
      image: thumbBuf,
      caption: `*Thumbnail Fallback*\n> _${lastError?.message || 'Media penuh tidak tersedia.'}_`
    }, sendOptions)
  }
  return reply(`Gagal membongkar View-Once: ${lastError?.message || 'Media sudah kedaluwarsa atau belum terekam.'}`)
}

export default {
  platform: 'whatsapp', // khusus WhatsApp (disembunyikan & ditolak di Telegram)
  name: 'rvo',
  alias: ['readvo', 'vo', 'readviewonce', 'cantik', 'ganteng'], // cantik/ganteng tidak tampil di menu
  category: 'tools',
  desc: 'Buka pesan View-Once (reply pesannya)',
  init: attachSocketHooks, // dipanggil loader tiap socket baru / plugin di-reload
  run,
  _test: { unwrapViewOncePayload, toBuffer }
}
