// Baca stiker bersuara yang DITERIMA.
// Baileys standar membuang field audio-nya saat decode (StickerMessage.audioMessage = 210,
// Message.audioStickerMessage = 1074), jadi decode-nya ditambal di sini.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const baileys = require('@whiskeysockets/baileys')

// Cari field length-delimited bernomor `field` di buf[pos, end).
function findField(buf, pos, end, field) {
  const varint = () => {
    let value = 0, mul = 1, byte
    do { byte = buf[pos++]; value += (byte & 0x7f) * mul; mul *= 128 } while (byte & 0x80 && pos < end)
    return value
  }
  let found = null
  while (pos < end) {
    const tag = varint()
    const wire = tag % 8
    if (wire === 0) varint()
    else if (wire === 1) pos += 8
    else if (wire === 5) pos += 4
    else if (wire === 2) {
      const len = varint()
      if (Math.floor(tag / 8) === field) found = buf.subarray(pos, pos + len)
      pos += len
    } else break
  }
  return found
}

function patchDecode(type, field, prop, schema) {
  if (!type?.decode || !schema?.decode || type['_dec_' + prop]) return
  const original = type.decode
  type.decode = function (reader, length, ...rest) {
    const isReader = !!reader?.buf
    const buf = isReader ? reader.buf : reader
    const start = isReader ? reader.pos : 0
    const end = length === undefined ? (isReader ? reader.len : reader.length) : start + length
    const message = original.call(this, reader, length, ...rest)
    if (!message[prop]) {
      const bytes = findField(buf, start, end, field)
      if (bytes) message[prop] = schema.decode(bytes)
    }
    return message
  }
  type['_dec_' + prop] = true
}

function install() {
  const M = baileys.proto?.Message
  if (!M) return
  patchDecode(M.StickerMessage, 210, 'audioMessage', M.AudioMessage)
  patchDecode(M, 1074, 'audioStickerMessage', M.FutureProofMessage)
}

// { sticker, audio } dari isi pesan; audio = null kalau stiker biasa; null kalau bukan stiker.
function parts(message) {
  const n = baileys.normalizeMessageContent(message) || {}
  const sticker = n.audioStickerMessage?.message?.stickerMessage || n.stickerMessage
  return sticker ? { sticker, audio: sticker.audioMessage || null } : null
}

// Cadangan: saat pesan di-reply, data audio kadang tidak ikut terbawa -> ingat per ID pesan.
const seen = new Map()
function remember(id, message) {
  const found = id && parts(message)
  if (!found?.audio) return
  seen.set(id, found.audio)
  if (seen.size > 500) seen.delete(seen.keys().next().value)
}
const recall = (id) => seen.get(id) || null

async function fetch(node, type) {
  const stream = await baileys.downloadContentFromMessage(node, type)
  const chunks = []
  for await (const c of stream) chunks.push(c)
  return Buffer.concat(chunks)
}

const _exports = { install, parts, remember, recall, fetch, findField, patchDecode }

export default _exports
export { _exports as 'module.exports' }
