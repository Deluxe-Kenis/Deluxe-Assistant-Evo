// cr: haimiya md saca
// lib/blacklistmem.js — penyimpanan blacklist member global (diadaptasi dari haimiyaai).
// Data: database/blacklistmem.json  { blacklist: [jid], details: { jid: {...} } }
'use strict'
const fs = require('fs')
const path = require('path')

const DB_PATH = path.join(__dirname, '..', 'database', 'blacklistmem.json')

function load() {
  try {
    const d = JSON.parse(fs.readFileSync(DB_PATH, 'utf8') || '{}')
    if (!Array.isArray(d.blacklist)) d.blacklist = []
    if (!d.details || typeof d.details !== 'object' || Array.isArray(d.details)) d.details = {}
    return d
  } catch {
    return { blacklist: [], details: {} }
  }
}
function save(d) {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true })
  fs.writeFileSync(DB_PATH, JSON.stringify(d, null, 2))
}
function normalizeJid(raw) {
  raw = String(raw || '').trim()
  if (!raw) return ''
  if (raw.includes('@')) return raw.replace(/:\d+@/, '@')
  let num = raw.replace(/\D/g, '')
  if (!num) return ''
  if (num.startsWith('0')) num = '62' + num.slice(1)
  return `${num}@s.whatsapp.net`
}
function add(jidRaw, opts = {}) {
  const jid = normalizeJid(jidRaw)
  if (!jid) return { ok: false, msg: 'Nomor / JID tidak valid.' }
  const d = load()
  const isNew = !d.blacklist.includes(jid)
  if (isNew) d.blacklist.push(jid)
  d.details[jid] = {
    reason: opts.reason || 'Melanggar aturan owner',
    addedAt: new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) + ' WIB',
    timestamp: Date.now()
  }
  save(d)
  return { ok: true, jid, isNew }
}
function remove(jidRaw) {
  const jid = normalizeJid(jidRaw)
  if (!jid) return { ok: false, msg: 'Nomor / JID tidak valid.' }
  const d = load()
  if (!d.blacklist.includes(jid)) return { ok: false, msg: 'Nomor tersebut tidak ada di blacklist.', jid }
  d.blacklist = d.blacklist.filter((x) => x !== jid)
  delete d.details[jid]
  save(d)
  return { ok: true, jid }
}
const list = () => load().blacklist
const detail = (jid) => load().details[normalizeJid(jid)] || null
const has = (jid) => load().blacklist.includes(normalizeJid(jid))

module.exports = { load, save, normalizeJid, add, remove, list, detail, has }
