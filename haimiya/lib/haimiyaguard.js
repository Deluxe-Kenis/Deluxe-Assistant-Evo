// cr: haimiya md saca
// lib/haimiyaguard.js — proteksi grup ala haimiyaai: antilink2 (hapus), antilinkcapcut, antipromosi, antitoxic (hapus/kick),
// antitagswkick, antibot (hapus/kick, daftar bot terdeteksi), dan pelacak aktivitas untuk .sidercek / .siderkick.
// Satu penyimpanan: database/haimiyaguard.json. Dipakai plugins/group/haimiya-anti.js (perintah) dan plugins/system/haimiya-anti-hook.js (deteksi).
'use strict'
const { createStore } = require('./store')
const { userOf } = require('./utils')
const DATA = require('./data/haimiyaguard.json')

const store = createStore('haimiyaguard', { groups: {}, bots: [], seen: {}, badwords: null })

// kunci pengaturan (sama dengan haimiyaai) -> nama tampil
const SETTINGS = {
  antilink2: 'antilink (hapus pesan)',
  antilinkCapcut: 'antilink capcut',
  antiPromosi: 'anti promosi',
  antiToxicKick: 'anti toxic (kick)',
  antitagswkick: 'anti tag sw (kick)',
  antibotkick: 'anti bot (kick)'
}

const group = (gid) => (store.data.groups[gid] ||= {})
const get = (gid, key) => !!group(gid)[key]
function set(gid, key, val) {
  group(gid)[key] = !!val
  store.save()
}

// ---------------------------------------------------------------- kata kasar & promosi
function badwords() {
  if (!Array.isArray(store.data.badwords)) {
    store.data.badwords = [...DATA.badwords]
    store.save()
  }
  return store.data.badwords
}
const addBadword = (w) => {
  const list = badwords()
  if (list.includes(w)) return false
  list.push(w)
  store.save()
  return true
}
const delBadword = (w) => {
  const list = badwords()
  const i = list.indexOf(w)
  if (i < 0) return false
  list.splice(i, 1)
  store.save()
  return true
}

function isToxic(text) {
  if (!text) return false
  const list = new Set(badwords())
  const words = String(text).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/\s+/).filter(Boolean)
  return words.some((w) => list.has(w.replace(/[^a-z0-9]/gi, '')))
}
const isPromosi = (text) => {
  const t = String(text || '').toLowerCase()
  return DATA.promo.some((k) => t.includes(k))
}

// ---------------------------------------------------------------- link
const RE = {
  link: /(https?:\/\/)?(chat\.whatsapp\.com|wa\.me|whatsapp\.com(\/channel)?|buka\s?tautan\s?ini\s?untuk\s?bergabung\s?ke\s?grup\s?whatsapp)/i,
  capcut: /(https?:\/\/)?(www\.)?capcut\.(com|net)/i
}

const inviteCache = new Map()
// true kalau teks memuat link undangan grup INI sendiri (boleh)
async function isOwnGroupLink(sock, gid, text) {
  try {
    let c = inviteCache.get(gid)
    if (!c || Date.now() - c.at > 600000) {
      c = { at: Date.now(), code: await sock.groupInviteCode(gid) }
      inviteCache.set(gid, c)
    }
    return !!(c.code && text && text.includes(c.code))
  } catch {
    return false
  }
}

// ---------------------------------------------------------------- peringatan (di memori, reset saat bot restart)
const warns = new Map()
function warn(gid, jid, max) {
  const k = `${gid}:${userOf(jid)}`
  const n = (warns.get(k) || 0) + 1
  if (n >= max) { warns.delete(k); return { n, kick: true } }
  warns.set(k, n)
  return { n, kick: false }
}
const maxWarn = () => {
  try { return parseInt(require('../config').antilink?.maxWarn) || 3 } catch { return 3 }
}

// ---------------------------------------------------------------- tag status grup (sama dengan detectGroupStatusMsg haimiyaai)
function detectGroupStatus(msg) {
  const raw = msg?.message || {}
  const layers = [
    raw, raw.ephemeralMessage?.message, raw.viewOnceMessage?.message, raw.viewOnceMessageV2?.message,
    raw.viewOnceMessageV2Extension?.message, raw.documentWithCaptionMessage?.message, raw.groupStatusMessage?.message,
    raw.groupStatusMessageV2?.message, raw.groupStatusMentionMessage?.message, raw.statusMentionMessage?.message
  ].filter(Boolean)
  const keyHit = (re) => layers.some((o) => o && typeof o === 'object' && Object.keys(o).some((k) => re.test(k)))
  const isTagSw = !!(
    layers.some((o) => o?.protocolMessage?.type === 25) || keyHit(/groupStatusMention|statusMention/i) ||
    raw.messageContextInfo?.groupStatusMention
  )
  const flag = layers.some((o) => o?.contextInfo?.isGroupStatus === true || Object.values(o).some((v) => v && typeof v === 'object' && v.contextInfo?.isGroupStatus === true))
  const isSwgc = !!(keyHit(/groupStatusMessage/i) || flag)
  return { isTagSw, isSwgc }
}

// ---------------------------------------------------------------- deteksi bot lain (dari library/antibot.js haimiyaai)
const BOT_PREFIXES = ['BAE5', 'BAE4', 'B1E', 'B24E', 'ALIP', 'LENA', 'HAIMIYA', 'QUEEN', 'FELZ', 'NEO', 'LYFE', 'XYZ']
const cleanJid = (j) => String(j || '').replace(/:\d+@/, '@').trim()
const numOf = (j) => cleanJid(j).split('@')[0]
const sameBot = (b, j) => {
  const bj = cleanJid(typeof b === 'string' ? b : b.jid || '')
  return bj === cleanJid(j) || (numOf(j) && numOf(bj) === numOf(j))
}

const bots = () => store.data.bots
const isKnownBot = (jid) => !!jid && bots().some((b) => sameBot(b, jid))
function registerBot(jid, reason = 'auto_detected') {
  if (!jid || isKnownBot(jid)) return false
  bots().push({ jid: cleanJid(jid), number: numOf(jid), detectedAt: new Date().toISOString(), reason })
  store.save()
  return true
}
function removeBot(jid) {
  const before = bots().length
  store.data.bots = bots().filter((b) => !sameBot(b, jid))
  if (store.data.bots.length !== before) { store.save(); return true }
  return false
}

// msg = pesan mentah Baileys
function isBotMessage(msg, sender) {
  if (!msg || msg.key?.fromMe) return false
  const id = msg.key?.id
  if (!id) return false
  if (/^3EB0[0-9A-F]{16,22}$/i.test(id)) return false // WhatsApp Web asli
  if (/^3A[0-9A-F]{18}$/i.test(id)) return false // iPhone asli
  const c = msg.message || {}
  const inter = (o) => o?.interactiveMessage && !o?.interactiveResponseMessage
  if (c.buttonsMessage || c.templateMessage || c.listMessage || c.botInvokeMessage || inter(c) ||
      inter(c.viewOnceMessage?.message) || inter(c.viewOnceMessageV2?.message)) return true
  if (id.startsWith('BAE5') && (id.length === 16 || id.length === 12)) return true
  if (BOT_PREFIXES.some((p) => id.startsWith(p) && (id.length === 16 || (id.length >= 18 && p.length >= 4)))) return true
  if (/(.)\1{6,}/.test(id)) return true
  return isKnownBot(sender)
}

// ---------------------------------------------------------------- pelacak aktivitas (sider)
function seen(gid, sender, name) {
  const g = (store.data.seen[gid] ||= {})
  const k = userOf(sender)
  const u = (g[k] ||= { messages: 0, lastMessage: 0, firstSeen: Date.now() })
  u.messages++
  u.lastMessage = Date.now()
  if (name) u.name = name
  store.save()
}

// daftar sider: non-admin yang >7 hari tidak chat (atau >7 hari tercatat tapi belum pernah chat)
function siders(gid, participants, days = 7) {
  const now = Date.now()
  const g = (store.data.seen[gid] ||= {})
  const out = []
  let active = 0, admins = 0
  for (const p of participants) {
    if (p.admin) { admins++; continue }
    const jid = p.phoneNumber ? `${String(p.phoneNumber).replace(/\D/g, '')}@s.whatsapp.net` : (p.jid || p.id)
    const k = userOf(p.phoneNumber || p.jid || p.id)
    let u = g[k] || g[userOf(p.id)]
    if (!u) u = g[k] = { messages: 0, lastMessage: 0, firstSeen: now }
    const ref = u.lastMessage > 0 ? u.lastMessage : u.firstSeen
    const d = Math.floor((now - ref) / 86400000)
    if (d > days) out.push({ jid, name: u.name || p.notify || k, days: d, never: !(u.lastMessage > 0), last: u.lastMessage })
    else active++
  }
  store.save()
  out.sort((a, b) => b.days - a.days)
  return { siders: out, active, admins }
}

module.exports = {
  store, SETTINGS, get, set, group, RE, isToxic, isPromosi, badwords, addBadword, delBadword, isOwnGroupLink, warn, maxWarn,
  detectGroupStatus, isBotMessage, isKnownBot, registerBot, removeBot, bots, seen, siders
}
