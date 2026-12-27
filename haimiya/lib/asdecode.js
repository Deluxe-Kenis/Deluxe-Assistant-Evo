// cr: haimiya md saca
// Stiker audio yang MASUK: Baileys tidak mengenal field audio di dalam stiker (StickerMessage.audioMessage = field 210,
// Message.audioStickerMessage = field 1074), jadi saat decode field itu dibuang dan suaranya hilang.
// Modul ini membungkus decode supaya field tersebut ikut terbaca (.as2vid, .upch2 stiker audio).
// Pesan yang sudah terlanjur diterima sebelum bot dihidupkan tidak berisi audio -> kirim ulang stikernya.
'use strict'

const done = new WeakSet()

function getReader() {
  try { return require('protobufjs/minimal').Reader } catch {}
  const bl = require.resolve('@whiskeysockets/baileys')
  return require(require.resolve('protobufjs/minimal', { paths: [bl] })).Reader
}

function install() {
  const baileys = require('@whiskeysockets/baileys')
  const M = baileys.proto && baileys.proto.Message
  if (!M || !M.StickerMessage || !M.AudioMessage || !M.FutureProofMessage) throw new Error('struktur proto tidak dikenali')
  const Reader = getReader()

  const rules = [
    [M.StickerMessage, 210, 'audioMessage', M.AudioMessage],
    [M, 1074, 'audioStickerMessage', M.FutureProofMessage]
  ]
  for (const [Type, fieldNo, name, Target] of rules) {
    if (done.has(Type)) continue
    const orig = Type.decode
    Type.decode = function (reader, length) {
      const rd = reader instanceof Reader ? reader : Reader.create(reader)
      const start = rd.pos
      const end = length === undefined ? rd.len : rd.pos + length
      const msg = orig.call(this, rd, length)
      if (msg && !msg[name]) {
        try {
          const sub = Reader.create(rd.buf.subarray(start, end))
          while (sub.pos < sub.len) {
            const t = sub.uint32()
            if (t >>> 3 === fieldNo && (t & 7) === 2) { msg[name] = Target.decode(sub.bytes()); break }
            sub.skipType(t & 7)
          }
        } catch {}
      }
      return msg
    }
    done.add(Type)
  }
  return true
}

module.exports = { install }
