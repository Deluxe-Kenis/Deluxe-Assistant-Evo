// CRM (relay message) — dipindah dari Haimiya MD, disesuaikan ke format plugin REZE.
//   .crm  [--clean] [--file]  (reply pesan)  -> kode  sock.relayMessage(m.chat, {...}, {})
//                                               --clean: buang thumbnail & contextInfo
//                                               --file : keluarkan sebagai relay.js (format JSON lama)
//   .crm2                      (reply pesan)  -> kirim ulang pesan itu + file <Tipe>.js berisi kodenya
//   .crm-snipp                 (reply pesan)  -> kirim ulang pesan itu + kodenya sebagai blok teks
//   .runcrm  (alias runcrm2, runcrm2-snipp)   -> reply teks/file kode (atau relay.js) -> pesan dikirim ulang
// Parser .runcrm hanya menerima objek literal (tanpa eval/fungsi), jadi aman dari kode sembarang.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import vm from 'vm'
const { generateWAMessageFromContent, jidNormalizedUser } = require('@whiskeysockets/baileys')

const MAX_TEXT = 60000          // di atas ini kode dikirim sebagai file
const MAX_FILE = 2 * 1024 * 1024
const THUMB_KEYS = new Set(['jpegThumbnail', 'thumbnail', 'thumbnailDirectPath', 'thumbnailSha256', 'thumbnailEncSha256'])

const isBytes = (v) => Buffer.isBuffer(v) || v instanceof Uint8Array || (v && typeof v === 'object' && v.type === 'Buffer' && Array.isArray(v.data))
const isLong = (v) => v && typeof v === 'object' && !isBytes(v) && typeof v.low === 'number' && typeof v.high === 'number' && Object.keys(v).every((k) => k === 'low' || k === 'high' || k === 'unsigned')
const longToNumber = (v) => { try { const n = Number((BigInt(v.high) << 32n) + BigInt(v.low >>> 0)); return Number.isSafeInteger(n) ? n : String((BigInt(v.high) << 32n) + BigInt(v.low >>> 0)) } catch { return 0 } }
const b64 = (v) => Buffer.from(v.data ?? v).toString('base64')

function unwrap(c) {
  if (!c || typeof c !== 'object') return c
  for (const k of ['ephemeralMessage', 'viewOnceMessage', 'viewOnceMessageV2', 'viewOnceMessageV2Extension', 'documentWithCaptionMessage']) {
    if (c[k]?.message) return unwrap(c[k].message)
  }
  return c
}

function hasViewOnce(obj, seen = new WeakSet()) {
  if (!obj || typeof obj !== 'object' || seen.has(obj)) return false
  seen.add(obj)
  if (obj.viewOnceMessage || obj.viewOnceMessageV2 || obj.viewOnceMessageV2Extension || obj.viewOnce === true) return true
  return Object.values(obj).some((v) => hasViewOnce(v, seen))
}

// bersihkan pesan jadi struktur yang aman dijadikan literal
function prune(node, clean) {
  if (node === null || node === undefined) return undefined
  if (isLong(node)) return longToNumber(node)
  if (Array.isArray(node)) return node.map((n) => prune(n, clean)).filter((v) => v !== undefined)
  if (typeof node === 'object' && !isBytes(node)) {
    const out = {}
    for (const [k, v] of Object.entries(node)) {
      if (typeof v === 'function') continue
      if (clean && (k === 'contextInfo' || THUMB_KEYS.has(k))) continue
      const p = prune(v, clean)
      if (p === undefined || p === '') continue
      if (Array.isArray(p) && !p.length) continue
      if (p && typeof p === 'object' && !isBytes(p) && !Object.keys(p).length) continue
      out[k] = p
    }
    return out
  }
  if (isBytes(node) && !b64(node)) return undefined
  return node
}

const safeKey = (k) => (/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(k) ? k : JSON.stringify(k))
function literal(node, depth = 0) {
  const pad = '  '.repeat(depth), padIn = '  '.repeat(depth + 1)
  if (node === undefined) return 'undefined'
  if (node === null) return 'null'
  const t = typeof node
  if (t === 'string') return JSON.stringify(node)
  if (t === 'number' || t === 'boolean') return String(node)
  if (t === 'bigint') return JSON.stringify(String(node))
  if (isBytes(node)) return `Buffer.from(${JSON.stringify(b64(node))}, "base64")`
  if (Array.isArray(node)) return node.length ? '[\n' + node.map((n) => padIn + literal(n, depth + 1)).join(',\n') + '\n' + pad + ']' : '[]'
  if (t === 'object') {
    const e = Object.entries(node).filter(([, v]) => v !== undefined)
    return e.length ? '{\n' + e.map(([k, v]) => `${padIn}${safeKey(k)}: ${literal(v, depth + 1)}`).join(',\n') + '\n' + pad + '}' : '{}'
  }
  return String(node)
}

function buildCode(message) {
  const body = literal(message).split('\n').map((l) => (l ? '  ' + l : l)).join('\n')
  return '=> sock.relayMessage(\n  m.chat,\n' + body + ',\n  {}\n)'
}

// ---------- parser aman ----------
function reviveBytes(v) {
  if (Array.isArray(v)) return v.map(reviveBytes)
  if (v && typeof v === 'object') {
    if (typeof v.$b64 === 'string' && Object.keys(v).length === 1) return Buffer.from(v.$b64, 'base64')
    const o = {}
    for (const k of Object.keys(v)) o[k] = reviveBytes(v[k])
    return o
  }
  return v
}

function parseRelayCode(raw) {
  const code = String(raw || '').trim()
  const mt = code.match(/^(?:=>\s*)?(?:sock|conn)\.relayMessage\(\s*(?:jid|m\.chat)\s*,\s*([\s\S]*?)\s*,\s*\{\s*\}\s*\)\s*;?$/)
  if (!mt) throw new Error('Format kode tidak dikenali. Harus berbentuk: sock.relayMessage(m.chat, { ... }, {})')
  let lit = mt[1].trim()
  if (!lit.startsWith('{')) throw new Error('Isi relay bukan objek')
  // Buffer.from("...", "base64") -> { "$b64": "..." }
  lit = lit.replace(/Buffer\.from\(\s*("(?:[A-Za-z0-9+/=]*)")\s*,\s*"base64"\s*\)/g, '{"$b64":$1}')
  const stripped = lit
    .replace(/"(?:\\.|[^"\\\n])*"/g, '0')
    .replace(/[A-Za-z_$][A-Za-z0-9_$]*(?=\s*:)/g, '0')
    .replace(/\b(?:true|false|null|undefined)\b/g, '0')
  if (!/^[\s{}\[\],:\-+.\d]*$/.test(stripped)) throw new Error('Kode ditolak: berisi ekspresi selain objek literal')
  const value = reviveBytes(vm.runInNewContext(`(${lit})`, Object.create(null), { timeout: 2000 }))
  if (!value || typeof value !== 'object' || Array.isArray(value) || !Object.keys(value).length) throw new Error('Isi relay kosong atau tidak valid')
  return value
}

// format lama: relay.js { type:'bot-crm-relay', payload } -> hanya JSON, tanpa eval
function parseRelayFile(raw) {
  let t = String(raw || '').trim().replace(/^export\s+default\s+/i, '').replace(/^module\.exports\s*=\s*/i, '').replace(/;\s*$/, '').trim()
  let json
  try { json = JSON.parse(t) } catch (e) { throw new Error('File relay bukan JSON yang valid: ' + e.message) }
  const payload = json?.payload || json?.message || json?.msg
  if (!payload || typeof payload !== 'object') throw new Error('Payload relay tidak ditemukan.')
  return reviveLegacy(payload)
}
const reviveLegacy = (v) => {
  if (Array.isArray(v)) return v.map(reviveLegacy)
  if (v && typeof v === 'object') {
    if (v.type === 'Buffer' && Array.isArray(v.data)) return Buffer.from(v.data)
    const o = {}; for (const k of Object.keys(v)) o[k] = reviveLegacy(v[k]); return o
  }
  return v
}

// interactive message dari relay.js lama: rapikan struktur supaya tombol dirender
function fixInteractive(payload) {
  if (!payload.interactiveMessage) return payload
  const msg = JSON.parse(JSON.stringify(payload))
  const it = msg.interactiveMessage
  for (const k of ['footer', 'nativeFlowMessage', 'header']) {
    if (it.body?.[k] && !it[k]) { it[k] = it.body[k]; delete it.body[k] }
  }
  if (!it.body || typeof it.body !== 'object') it.body = { text: String(it.body || '') }
  if (!it.nativeFlowMessage?.messageParamsJson) it.nativeFlowMessage = { ...(it.nativeFlowMessage || {}), messageParamsJson: '{}' }
  if (Array.isArray(it.nativeFlowMessage?.buttons)) {
    it.nativeFlowMessage.buttons = it.nativeFlowMessage.buttons.map((b) => (b.buttonParamsJson && typeof b.buttonParamsJson !== 'string' ? { ...b, buttonParamsJson: JSON.stringify(b.buttonParamsJson) } : b))
  }
  return { viewOnceMessage: { message: { messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 }, interactiveMessage: it } } }
}

async function relay(sock, m, content) {
  const botJid = sock.user?.id ? jidNormalizedUser(sock.user.id) : m.sender
  const wa = generateWAMessageFromContent(m.chat, content, { userJid: botJid, quoted: m.msg })
  await sock.relayMessage(wa.key.remoteJid, wa.message, { messageId: wa.key.id })
}

async function quotedCode(m) {
  const q = m.quoted
  if (!q) return null
  const c = unwrap(q.message)
  const doc = c?.documentMessage
  if (doc) {
    if (Number(doc.fileLength || 0) > MAX_FILE) throw new Error('File terlalu besar (maks 2 MB).')
    const buf = await q.download()
    if (!buf?.length) throw new Error('Gagal mengunduh file.')
    if (buf.length > MAX_FILE) throw new Error('File terlalu besar (maks 2 MB).')
    return Buffer.from(buf).toString('utf8')
  }
  return q.text || c?.conversation || c?.extendedTextMessage?.text || null
}

const RUN = ['runcrm', 'runcrm2', 'runcrm2-snipp']

export default {
  name: 'crm',
  alias: ['crm2', 'crm-snipp', ...RUN],
  category: 'owner',
  owner: true,
  platform: 'whatsapp',
  desc: 'Relay pesan: crm (ambil kode), crm2/crm-snipp, runcrm (kirim ulang dari kode)',

  async run({ sock, m, command, args, text, reply, prefix }) {
    // ---------- RUN ----------
    if (RUN.includes(command)) {
      try {
        const inline = m.text.replace(/^\S+\s*/, '').trim()
        const raw = inline || await quotedCode(m)
        if (!raw) return reply(`Reply kode relay (teks / file .js dari ${prefix}crm), lalu kirim *${prefix}${command}*`)
        const isLegacy = /^\s*(?:module\.exports\s*=|export\s+default\s+)?\s*\{[\s\S]*"type"\s*:\s*"bot-crm-relay"/.test(raw)
        const content = isLegacy ? fixInteractive(parseRelayFile(raw)) : parseRelayCode(raw)
        await relay(sock, m, content)
        return sock.sendMessage(m.chat, { react: { text: '✅', key: m.msg.key } }).catch(() => {})
      } catch (e) {
        console.error('[crm:run]', e)
        return reply('❌ Gagal menjalankan CRM.\n\n' + (e.message || e))
      }
    }

    // ---------- CRM / CRM2 / CRM-SNIPP ----------
    const rawQ = m.quoted?.message
    if (!rawQ) return reply(`Reply pesan yang mau diambil kodenya, lalu kirim *${prefix}${command}*${command === 'crm' ? '  [--clean] [--file]' : ''}`)
    if (hasViewOnce(rawQ)) return reply('❌ Pesan view-once tidak bisa diambil.')
    const clean = args.includes('--clean')
    const asFile = args.includes('--file')

    try {
      const content = unwrap(rawQ)
      const message = prune(content, clean)
      if (!message || !Object.keys(message).length) return reply('Isi pesan kosong, tidak ada yang bisa diambil.')

      if (command === 'crm' && asFile) {
        const data = { type: 'bot-crm-relay', version: 1, createdAt: new Date().toISOString(), creator: global.botName || 'Haimiya MD', payload: JSON.parse(JSON.stringify(message)) }
        return sock.sendMessage(m.chat, {
          document: Buffer.from(`module.exports = ${JSON.stringify(data, null, 2)};\n`), mimetype: 'application/javascript', fileName: 'relay.js',
          caption: `✅ *CRM berhasil dibuat*\nReply file ini lalu kirim *${prefix}runcrm*`
        }, { quoted: m.msg })
      }

      const code = buildCode(message)

      if (command === 'crm') {
        if (code.length > MAX_TEXT) {
          return sock.sendMessage(m.chat, { document: Buffer.from(code), mimetype: 'text/javascript', fileName: 'crm.js', caption: `Kode ${code.length} karakter dikirim sebagai file. Pakai *--clean* untuk memperkecil.` }, { quoted: m.msg })
        }
        return sock.sendMessage(m.chat, { text: code }, { quoted: m.msg })
      }

      // crm2 / crm-snipp: kirim ulang pesannya dulu
      const relayContent = typeof content.conversation === 'string' ? (({ conversation, ...rest }) => ({ ...rest, extendedTextMessage: { text: conversation } }))(content) : content
      await relay(sock, m, relayContent)

      if (command === 'crm-snipp') {
        const fenced = '```javascript\n' + code + '\n```'
        if (fenced.length > MAX_TEXT) return sock.sendMessage(m.chat, { document: Buffer.from(code), mimetype: 'text/javascript', fileName: 'crm.js' }, { quoted: m.msg })
        return sock.sendMessage(m.chat, { text: fenced }, { quoted: m.msg })
      }
      const type = Object.keys(message)[0] || 'Unknown Message'
      const fileName = `${type[0].toUpperCase()}${type.slice(1)}.js`
      await sock.sendMessage(m.chat, { document: Buffer.from(code), mimetype: 'text/javascript', fileName, caption: `📄 ${fileName}` }, { quoted: m.msg })
      return sock.sendMessage(m.chat, { react: { text: '✅', key: m.msg.key } }).catch(() => {})
    } catch (e) {
      console.error('[crm]', e)
      return reply('❌ Gagal membuat CRM.\n\n' + (e.message || e))
    }
  }
}
