/*
 * Plugin   : tema — cambiar el tema de color / fondo de chat del grupo
 * Crédito  : kurezaproject
 * Original : lógica base de PutraMods Officiall / Vyn Group
 * Uso      : .tema #ff69b4 | .tema pink | .tema reset
 *            envía/responde una foto + .tema      -> fondo con foto
 *            .tema https://link-foto.jpg   -> fondo desde URL
 * Requisito: en grupo, remitente admin del grupo / owner. Requiere un Baileys con
 *            signalRepository.encryptGroupMessage + sendNode (se comprueba automáticamente).
 */

import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import fs from 'fs'
import os from 'os'
import path from 'path'
import crypto from 'crypto'
const baileys = require('@whiskeysockets/baileys')

const COLORS = {
  pink: 'ff69b4', biru: '1e90ff', ungu: '9b59b6', hitam: '121212', hijau: '2ecc71',
  merah: 'e74c3c', kuning: 'f1c40f', oren: 'e67e22', putih: 'f5f6fa'
}

const num = (jid) => String(jid || '').split('@')[0].split(':')[0]
const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest()

// Mini escritor de protobuf (varint / fixed32 / float / bytes)
class ProtoWriter {
  constructor() { this.b = [] }
  varint(v) {
    let n = BigInt(v)
    if (n < 0n) n += 1n << 64n
    while (n > 0x7fn) { this.b.push(0x80 | Number(n & 0x7fn)); n >>= 7n }
    this.b.push(Number(n))
    return this
  }
  tag(field, wire) { return this.varint((field << 3) | wire) }
  int(field, v) { return this.tag(field, 0).varint(v) }
  bool(field, v) { return this.int(field, v ? 1 : 0) }
  fixed32(field, v) {
    this.tag(field, 5)
    const buf = Buffer.alloc(4)
    buf.writeUInt32LE(v >>> 0)
    for (const x of buf) this.b.push(x)
    return this
  }
  float(field, v) {
    this.tag(field, 5)
    const buf = Buffer.alloc(4)
    buf.writeFloatLE(v)
    for (const x of buf) this.b.push(x)
    return this
  }
  bytes(field, data) {
    this.tag(field, 2).varint(data.length)
    for (const x of data) this.b.push(x)
    return this
  }
  string(field, s) { return this.bytes(field, Buffer.from(String(s))) }
  done() { return Buffer.from(this.b) }
}

// settings: { settingTimestampMs, clearTheme | solidColor{light,dark,doodle} | customImage{...} }
function buildThemeBytes(settings) {
  const w = new ProtoWriter().int(1, settings.settingTimestampMs || Date.now())
  if (settings.clearTheme) {
    w.bool(2, true)
  } else if (settings.solidColor) {
    const c = settings.solidColor
    w.bytes(11, new ProtoWriter().fixed32(1, c.light).fixed32(2, c.dark).bool(3, c.doodle !== false).done())
  } else if (settings.customImage) {
    const c = settings.customImage
    w.bytes(13, new ProtoWriter()
      .string(1, c.directPath).bytes(2, c.mediaKey).bytes(3, c.fileEncSha256).bytes(4, c.fileSha256)
      .float(5, c.dimLevel || 0).done())
  }
  return w.done()
}

// Cifrado de la imagen de fondo (HKDF "WhatsApp Chat Wallpaper Keys" + AES-256-CBC + HMAC 10 bytes)
function encryptWallpaper(buf) {
  const mediaKey = crypto.randomBytes(32)
  const expanded = Buffer.from(crypto.hkdfSync('sha256', mediaKey, Buffer.alloc(32), Buffer.from('WhatsApp Chat Wallpaper Keys'), 112))
  const iv = expanded.subarray(0, 16)
  const cipher = crypto.createCipheriv('aes-256-cbc', expanded.subarray(16, 48), iv)
  const enc = Buffer.concat([cipher.update(buf), cipher.final()])
  const mac = crypto.createHmac('sha256', expanded.subarray(48, 80)).update(Buffer.concat([iv, enc])).digest().subarray(0, 10)
  const encFile = Buffer.concat([enc, mac])
  return { encFile, mediaKey, fileSha256: sha256(buf), fileEncSha256: sha256(encFile) }
}

async function uploadViaMediaConn(sock, encFile, fileEncSha256) {
  const conn = (await sock.refreshMediaConn?.(false).catch(() => null)) || (await sock.refreshMediaConn?.(true).catch(() => null))
  const auth = conn?.auth
  if (!auth) return null
  const hosts = conn.hosts?.length ? conn.hosts : [{ hostname: 'mmg.whatsapp.net' }]
  const token = fileEncSha256.toString('base64url')
  for (const h of hosts) {
    const url = `https://${h.hostname || h}/mms/chat-wallpaper-image/${encodeURIComponent(token)}?auth=${encodeURIComponent(auth)}&token=${encodeURIComponent(token)}`
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/octet-stream', Origin: 'https://web.whatsapp.com' },
        body: encFile
      })
      if (!res.ok) continue
      const json = await res.json().catch(() => null)
      const directPath = json?.direct_path || json?.directPath
      if (directPath) return directPath
    } catch {}
  }
  return null
}

async function uploadWallpaper(sock, imageBuf) {
  const { encFile, mediaKey, fileSha256, fileEncSha256 } = encryptWallpaper(imageBuf)
  const viaConn = await uploadViaMediaConn(sock, encFile, fileEncSha256)
  if (viaConn) return { directPath: viaConn, mediaKey, fileEncSha256, fileSha256 }

  // Fallback: subida nativa de Baileys mediante archivo temporal
  const tmp = path.join(os.tmpdir(), `wp_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.enc`)
  try {
    fs.writeFileSync(tmp, encFile)
    const up = await sock.waUploadToServer(tmp, { fileEncSha256B64: fileEncSha256.toString('base64'), mediaType: 'image' })
    if (!up?.directPath) throw new Error('El servidor CDN no devolvió directPath')
    return { directPath: up.directPath, mediaKey, fileEncSha256, fileSha256 }
  } finally {
    try { fs.unlinkSync(tmp) } catch {}
  }
}

async function fetchImage(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(30000) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  if (!/^image\//i.test(res.headers.get('content-type') || '')) throw new Error('La URL no es un archivo de imagen')
  return Buffer.from(await res.arrayBuffer())
}

function findImage(m) {
  for (const c of [m, m.quoted].filter(Boolean)) {
    if (c.isImage || c.type === 'imageMessage' || c.type === 'stickerMessage') return c
  }
  return null
}

const isAdmin = (p) => p?.admin === 'admin' || p?.admin === 'superadmin'
const matches = (p, ids) => [p.id, p.lid, p.jid, p.phoneNumber].some((x) => x && ids.has(num(x)))

async function run({ sock, m, text, prefix, command, reply, isOwner }) {
  const input = String(text || '').trim()
  const group = m.chat
  const react = (emoji) => sock.sendMessage(group, { react: { text: emoji, key: m.key } }).catch(() => {})

  const meta = await sock.groupMetadata(group).catch(() => null)
  if (!meta) return reply('❌ No se pudieron obtener los datos del grupo.')

  const me = sock.authState?.creds?.me || sock.user || {}
  const botIds = new Set([num(me.id), num(me.lid)].filter(Boolean))
  const senderIds = new Set([num(m.sender), ...(m.altIds || []).map(num)].filter(Boolean))
  const senderIsAdmin = meta.participants?.some((p) => matches(p, senderIds) && isAdmin(p))
  const botIsAdmin = meta.participants?.some((p) => matches(p, botIds) && isAdmin(p))
  if (!senderIsAdmin && !isOwner) return reply('❌ Solo para admins del grupo / owner.')
  if (meta.restrict && !botIsAdmin) return reply('❌ Haz admin al bot primero (el grupo está restringido).')

  const imageSrc = findImage(m)
  const urlMatch = input.match(/^(https?:\/\/\S+)$/i)
  if (!input && !imageSrc) {
    return reply(
      `🎨 *TEMA Y FONDO DEL GRUPO*\n\n` +
      `• \`${prefix}${command} #ff69b4\` → color hex\n` +
      `• \`${prefix}${command} pink\` → color rápido\n  _(${Object.keys(COLORS).join(', ')})_\n` +
      `• Responde/envía una foto + \`${prefix}${command}\` → fondo\n` +
      `• \`${prefix}${command} <enlace foto>\` → fondo desde URL\n` +
      `• \`${prefix}${command} reset\` → volver al predeterminado`
    )
  }
  if (typeof sock.signalRepository?.encryptGroupMessage !== 'function' || typeof sock.sendNode !== 'function') {
    return reply('❌ El Baileys de este bot todavía no admite cambiar el tema del grupo.')
  }

  await react('⏳')
  try {
    const settings = { settingTimestampMs: Date.now() }
    const hex = COLORS[input.toLowerCase()] || (/^#?[0-9a-f]{6}$/i.test(input) ? input.replace('#', '') : null)
    let label

    if (/^(reset|hapus|clear)$/i.test(input)) {
      settings.clearTheme = true
      label = 'Restablecido a predeterminado'
    } else if (hex) {
      const argb = (0xff000000 | parseInt(hex, 16)) >>> 0
      settings.solidColor = { light: argb, dark: argb, doodle: true }
      label = `Color #${hex.toUpperCase()}`
    } else {
      if (!imageSrc && !urlMatch) {
        return reply(`Formato no reconocido. Usa hex (\`#ff69b4\`), nombre de color, foto, o \`${prefix}${command} reset\`.`)
      }
      const img = imageSrc ? Buffer.from(await imageSrc.download()) : await fetchImage(urlMatch[1])
      if (!img?.length) throw new Error('Imagen vacía o no se pudo descargar.')
      if (img.length > 10 * 1024 * 1024) throw new Error('Tamaño máximo de imagen: 10 MB.')
      settings.customImage = { ...(await uploadWallpaper(sock, img)), dimLevel: 0 }
      label = imageSrc ? 'Fondo de foto' : 'Fondo desde URL'
    }

    const protocol = new ProtoWriter().int(2, 34).bytes(30, buildThemeBytes(settings)).done()
    const message = new ProtoWriter().bytes(12, protocol).done()
    const addressingMode = meta.addressingMode || 'lid'
    const meId = addressingMode === 'lid' && me.lid ? me.lid : me.id
    const padded = typeof baileys.writeRandomPadMax16 === 'function' ? baileys.writeRandomPadMax16(message) : message
    const { ciphertext } = await sock.signalRepository.encryptGroupMessage({ group, data: padded, meId })

    await sock.sendNode({
      tag: 'message',
      attrs: { id: baileys.generateMessageIDV2(me.id), to: group, type: 'media', addressing_mode: addressingMode },
      content: [{ tag: 'enc', attrs: { v: '2', type: 'skmsg', mediatype: 'chat_theme' }, content: ciphertext }]
    })
    await react('✅')
    return reply(`✅ ¡Tema del grupo cambiado!\n🎨 ${label}`)
  } catch (e) {
    console.error('[tema]', e)
    await react('❌')
    return reply(`❌ No se pudo cambiar el tema del grupo:\n> ${e.message}`)
  }
}

export default {
  platform: 'whatsapp', // solo WhatsApp (oculto y rechazado en Telegram)
  name: 'tema',
  alias: ['settema', 'theme', 'temagc'],
  category: 'group',
  group: true,
  desc: 'Cambiar el tema y fondo de chat del grupo',
  run,
  _test: { ProtoWriter, buildThemeBytes, encryptWallpaper }
}
