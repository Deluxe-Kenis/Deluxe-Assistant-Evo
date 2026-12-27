// CRM (relay message) — movido de Haimiya MD, adaptado al formato de plugin REZE.
//   #crm  [--clean] [--file]  (responde a un mensaje)  -> código  sock.relayMessage(m.chat, {...}, {})
//                                               --clean: quita miniatura y contextInfo
//                                               --file : lo entrega como relay.js (formato JSON antiguo)
//   #crm2                      (responde a un mensaje)  -> reenvía ese mensaje + archivo <Tipo>.js con su código
//   #crm-snipp                 (responde a un mensaje)  -> reenvía ese mensaje + su código como bloque de texto
//   #runcrm  (alias runcrm2, runcrm2-snipp)   -> responde a texto/archivo de código (o relay.js) -> reenvía el mensaje
// El parser de #runcrm solo acepta objetos literales (sin eval/funciones), así que es seguro frente a código arbitrario.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import vm from 'vm'
const { generateWAMessageFromContent, jidNormalizedUser } = require('@whiskeysockets/baileys')

const MAX_TEXT = 60000          // por encima de esto el código se envía como archivo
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

// limpiar el mensaje hasta una estructura segura como literal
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

// ---------- parser seguro ----------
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
  if (!mt) throw new Error('Formato de código no reconocido. Debe ser: sock.relayMessage(m.chat, { ... }, {})')
  let lit = mt[1].trim()
  if (!lit.startsWith('{')) throw new Error('El contenido de relay no es un objeto')
  // Buffer.from("...", "base64") -> { "$b64": "..." }
  lit = lit.replace(/Buffer\.from\(\s*("(?:[A-Za-z0-9+/=]*)")\s*,\s*"base64"\s*\)/g, '{"$b64":$1}')
  const stripped = lit
    .replace(/"(?:\\.|[^"\\\n])*"/g, '0')
    .replace(/[A-Za-z_$][A-Za-z0-9_$]*(?=\s*:)/g, '0')
    .replace(/\b(?:true|false|null|undefined)\b/g, '0')
  if (!/^[\s{}\[\],:\-+.\d]*$/.test(stripped)) throw new Error('Código rechazado: contiene expresiones que no son un objeto literal')
  const value = reviveBytes(vm.runInNewContext(`(${lit})`, Object.create(null), { timeout: 2000 }))
  if (!value || typeof value !== 'object' || Array.isArray(value) || !Object.keys(value).length) throw new Error('El contenido de relay está vacío o no es válido')
  return value
}

// formato antiguo: relay.js { type:'bot-crm-relay', payload } -> solo JSON, sin eval
function parseRelayFile(raw) {
  let t = String(raw || '').trim().replace(/^export\s+default\s+/i, '').replace(/^module\.exports\s*=\s*/i, '').replace(/;\s*$/, '').trim()
  let json
  try { json = JSON.parse(t) } catch (e) { throw new Error('El archivo relay no es un JSON válido: ' + e.message) }
  const payload = json?.payload || json?.message || json?.msg
  if (!payload || typeof payload !== 'object') throw new Error('No se encontró el payload del relay.')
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

// mensaje interactivo de relay.js antiguo: ordenar la estructura para que se rendericen los botones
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
    if (Number(doc.fileLength || 0) > MAX_FILE) throw new Error('Archivo demasiado grande (máx. 2 MB).')
    const buf = await q.download()
    if (!buf?.length) throw new Error('No se pudo descargar el archivo.')
    if (buf.length > MAX_FILE) throw new Error('Archivo demasiado grande (máx. 2 MB).')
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
  desc: 'Relay de mensajes: crm (obtener código), crm2/crm-snipp, runcrm (reenviar desde código)',

  async run({ sock, m, command, args, text, reply, prefix }) {
    // ---------- RUN ----------
    if (RUN.includes(command)) {
      try {
        const inline = m.text.replace(/^\S+\s*/, '').trim()
        const raw = inline || await quotedCode(m)
        if (!raw) return reply(`Responde al código relay (texto / archivo .js de ${prefix}crm), y luego envía *${prefix}${command}*`)
        const isLegacy = /^\s*(?:module\.exports\s*=|export\s+default\s+)?\s*\{[\s\S]*"type"\s*:\s*"bot-crm-relay"/.test(raw)
        const content = isLegacy ? fixInteractive(parseRelayFile(raw)) : parseRelayCode(raw)
        await relay(sock, m, content)
        return sock.sendMessage(m.chat, { react: { text: '✅', key: m.msg.key } }).catch(() => {})
      } catch (e) {
        console.error('[crm:run]', e)
        return reply('❌ No se pudo ejecutar el CRM.\n\n' + (e.message || e))
      }
    }

    // ---------- CRM / CRM2 / CRM-SNIPP ----------
    const rawQ = m.quoted?.message
    if (!rawQ) return reply(`Responde al mensaje del que quieres sacar el código, y luego envía *${prefix}${command}*${command === 'crm' ? '  [--clean] [--file]' : ''}`)
    if (hasViewOnce(rawQ)) return reply('❌ No se puede obtener el código de un mensaje de ver una sola vez.')
    const clean = args.includes('--clean')
    const asFile = args.includes('--file')

    try {
      const content = unwrap(rawQ)
      const message = prune(content, clean)
      if (!message || !Object.keys(message).length) return reply('El contenido del mensaje está vacío, no hay nada que obtener.')

      if (command === 'crm' && asFile) {
        const data = { type: 'bot-crm-relay', version: 1, createdAt: new Date().toISOString(), creator: global.botName || 'Haimiya MD', payload: JSON.parse(JSON.stringify(message)) }
        return sock.sendMessage(m.chat, {
          document: Buffer.from(`module.exports = ${JSON.stringify(data, null, 2)};\n`), mimetype: 'application/javascript', fileName: 'relay.js',
          caption: `✅ *CRM creado correctamente*\nResponde a este archivo y luego envía *${prefix}runcrm*`
        }, { quoted: m.msg })
      }

      const code = buildCode(message)

      if (command === 'crm') {
        if (code.length > MAX_TEXT) {
          return sock.sendMessage(m.chat, { document: Buffer.from(code), mimetype: 'text/javascript', fileName: 'crm.js', caption: `Código de ${code.length} caracteres enviado como archivo. Usa *--clean* para reducirlo.` }, { quoted: m.msg })
        }
        return sock.sendMessage(m.chat, { text: code }, { quoted: m.msg })
      }

      // crm2 / crm-snipp: primero reenvía el mensaje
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
      return reply('❌ No se pudo crear el CRM.\n\n' + (e.message || e))
    }
  }
}
