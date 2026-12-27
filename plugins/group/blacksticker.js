/*
 * Plugin : blstik — lista negra de stickers en el grupo (port de Lulli Bot / JoooTzyh)
 * Uso    : .blstik (responde a un sticker)       -> añadir a la lista negra
 *          .whitesticker (responde a un sticker) -> quitar de la lista negra
 *          .listblstik                           -> ver la lista
 * Requisito: en grupo, remitente admin del grupo / owner.
 * Aplicación: handler.js llama a enforce() para cada sticker entrante en el grupo;
 *             si coincide y el bot es admin -> se elimina el mensaje del sticker.
 * DB     : database/blacklist_sticker.json (mismo formato que la versión original)
 */
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import crypto from 'crypto'

const DB = path.join(__dirname, '..', '..', 'database', 'blacklist_sticker.json')
const REMOVE = new Set(['whitesticker', 'unblstik', 'unblsticker', 'unblackliststiker', 'delblstik', 'unblacksticker'])
const LIST = new Set(['listblstik', 'listblsticker'])

const num = (jid) => String(jid || '').split('@')[0].split(':')[0]
const isAdminRole = (p) => p?.admin === 'admin' || p?.admin === 'superadmin'
const matches = (p, ids) => [p.id, p.lid, p.jid, p.phoneNumber].some((x) => x && ids.has(num(x)))

// sha256 del sticker -> base64 (32 bytes), acepta Buffer/Uint8Array/array/hex/base64
function normHash(v) {
  if (!v) return null
  try {
    let b
    if (Buffer.isBuffer(v) || v instanceof Uint8Array) b = Buffer.from(v)
    else if (Array.isArray(v)) b = Buffer.from(v)
    else if (typeof v === 'object' && v.type === 'Buffer' && Array.isArray(v.data)) b = Buffer.from(v.data)
    else if (typeof v === 'object' && Object.keys(v).length && Object.values(v).every((x) => typeof x === 'number')) b = Buffer.from(Object.values(v))
    else if (typeof v === 'string') {
      const s = v.trim()
      if (!s) return null
      b = /^[a-f\d]{64}$/i.test(s) ? Buffer.from(s, 'hex') : Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64')
    } else return null
    return b.length === 32 ? b.toString('base64') : null
  } catch { return null }
}

function readDb() {
  if (!fs.existsSync(DB)) return []
  let raw
  try { raw = JSON.parse(fs.readFileSync(DB, 'utf8')) } catch (e) { throw new Error('No se pudo leer la base de datos de stickers en lista negra: ' + e.message) }
  if (Array.isArray(raw)) return raw
  const hashes = Array.isArray(raw?.sha256) ? raw.sha256 : Array.isArray(raw?.stickers) ? raw.stickers : []
  const visual = Array.isArray(raw?.visual) ? raw.visual : []
  return Array.from({ length: Math.max(hashes.length, visual.length) }, (_, i) => {
    const h = hashes[i]
    return h && typeof h === 'object'
      ? { ...h, sha256: normHash(h.sha256) || h.sha256 || null, visual: h.visual || visual[i] || null }
      : { sha256: normHash(h) || h || null, visual: visual[i] || null, addedBy: 'Admin', date: '' }
  })
}

function writeDb(list) {
  fs.mkdirSync(path.dirname(DB), { recursive: true })
  const out = list.map((e, i) => ({
    id: i + 1, sha256: normHash(e.sha256) || e.sha256 || null, visual: e.visual || null,
    addedBy: e.addedBy || 'Admin', date: e.date || ''
  }))
  fs.writeFileSync(DB + '.tmp', JSON.stringify(out, null, 2))
  fs.renameSync(DB + '.tmp', DB)
}

// huella visual 16x16 en escala de grises (resistente a la recodificación del sticker); null si no está sharp
async function visualHash(buf) {
  try {
    const sharp = require('sharp')
    const raw = await sharp(buf, { animated: false, page: 0 }).resize(16, 16, { fit: 'fill' }).grayscale().raw().toBuffer()
    return crypto.createHash('sha256').update(raw).digest('hex')
  } catch { return null }
}

const inList = (list, sha, vis) => list.findIndex((e) =>
  (sha && e?.sha256 && normHash(e.sha256) === sha) || (vis && e?.visual && e.visual === vis))

// Lo llama el handler para cada sticker entrante en el grupo. Borra si está en la lista negra y el bot es admin.
async function enforce(sock, m) {
  let list
  try { list = readDb() } catch { return false }
  if (!list.length) return false
  const content = m.msg?.message
  const st = content?.stickerMessage || content?.ephemeralMessage?.message?.stickerMessage || content?.viewOnceMessage?.message?.stickerMessage
  let sha = normHash(st?.fileSha256)
  let hit = sha && inList(list, sha, null) !== -1
  if (!hit && list.some((e) => e.visual)) {
    const buf = await m.download().catch(() => null)
    if (Buffer.isBuffer(buf) && buf.length) hit = inList(list, null, await visualHash(buf)) !== -1
  }
  if (!hit) return false
  const meta = await sock.groupMetadata(m.chat).catch(() => null)
  if (!meta) return false
  const botIds = new Set([num(sock.user?.id), num(sock.user?.lid)].filter(Boolean))
  if (!meta.participants?.some((p) => matches(p, botIds) && isAdminRole(p))) return false
  const senderIds = new Set([num(m.sender), ...(m.altIds || []).map(num)].filter(Boolean))
  if (meta.participants?.some((p) => matches(p, senderIds) && isAdminRole(p))) return false // los admins están exentos
  await sock.sendMessage(m.chat, { delete: m.key }).catch(() => {})
  return true
}

export default {
  platform: 'whatsapp',
  name: 'blstik',
  alias: ['blackliststiker', 'blsticker', 'listblstik', 'listblsticker', ...REMOVE],
  category: 'group',
  group: true,
  desc: 'Lista negra de stickers en el grupo (responde al sticker) — #blstik / #whitesticker / #listblstik',
  enforce,

  async run(ctx) {
    const { sock, m, command, reply, isOwner } = ctx
    const cmd = String(command || '').toLowerCase()
    const react = (e) => sock.sendMessage(m.chat, { react: { text: e, key: m.key } }).catch(() => {})

    const meta = await sock.groupMetadata(m.chat).catch(() => null)
    if (!meta) return reply('No se pudieron obtener los datos del grupo.')
    const senderIds = new Set([num(m.sender), ...(m.altIds || []).map(num)].filter(Boolean))
    if (!isOwner && !meta.participants?.some((p) => matches(p, senderIds) && isAdminRole(p))) return reply('Solo para admins del grupo / owner.')

    let list
    try { list = readDb() } catch (e) { return reply('❌ ' + e.message) }

    if (LIST.has(cmd)) {
      if (!list.length) return reply('📂 La lista negra de stickers todavía está vacía.')
      const rows = list.map((e, i) => `*#${i + 1}* • Por: ${num(e.addedBy || 'Admin')}${e.date ? ` (${e.date})` : ''}`)
      return reply(`*📋 LISTA NEGRA DE STICKERS (${list.length})*\n\n${rows.join('\n')}`)
    }

    const remove = REMOVE.has(cmd)
    const q = m.quoted
    const st = q?.message && (q.message.stickerMessage || q.message.audioStickerMessage?.message?.stickerMessage)
    if (!q || (q.type !== 'stickerMessage' && !st)) return reply(`⚠️ ¡Responde a un sticker con el comando *${remove ? 'whitesticker' : 'blstik'}*!`)

    await react('🕒')
    let sha = normHash(st?.fileSha256)
    let vis = null
    const buf = await q.download().catch(() => null)
    if (Buffer.isBuffer(buf) && buf.length) {
      if (!sha) sha = crypto.createHash('sha256').update(buf).digest('base64')
      vis = await visualHash(buf)
    }
    if (!sha && !vis) {
      await react('❌')
      return reply(`⚠️ No se pudieron leer los datos del sticker. Asegúrate de responder a un sticker válido con el comando *${remove ? 'whitesticker' : 'blstik'}*!`)
    }

    const idx = inList(list, sha, vis)
    if (remove) {
      if (idx === -1) { await react('❌'); return reply('⚠️ Este sticker no está en la lista negra.') }
      list.splice(idx, 1); writeDb(list)
      await react('✅')
      return reply('✅ ¡Sticker eliminado de la lista negra!')
    }
    if (idx !== -1) { await react('⚠️'); return reply('⚠️ ¡Este sticker ya está registrado en la lista negra!') }
    list.push({ sha256: sha, visual: vis, addedBy: m.sender || 'Admin', date: new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) })
    writeDb(list)
    await react('✅')
    return reply('✅ *¡Sticker añadido a la lista negra!*\nEl bot debe ser admin para que este sticker se elimine automáticamente.')
  }
}
