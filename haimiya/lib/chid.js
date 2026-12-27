// cr: haimiya md saca
// Daftar ID channel (newsletter) untuk .upch / .upch2. Disimpan di database/chid.json (tahan restart).
// Urutan sumber: daftar .setchid/.addchid -> global.idch (settings.js) -> saluran bawaan .setch.
'use strict'
const fs = require('fs')
const path = require('path')

const FILE = path.join((global.HM_ROOT || process.cwd()), 'database', 'chid.json')

function load() {
  try {
    const j = JSON.parse(fs.readFileSync(FILE, 'utf8'))
    return Array.isArray(j.list) ? j.list.filter((x) => typeof x === 'string') : []
  } catch { return [] }
}
function save(list) {
  try {
    fs.mkdirSync(path.dirname(FILE), { recursive: true })
    fs.writeFileSync(FILE, JSON.stringify({ list }, null, 2))
  } catch (e) { console.log('[CHID] gagal menyimpan:', e.message) }
}

// "120363...@newsletter" atau hanya angkanya -> bentuk lengkap; selain itu null
function normalize(v) {
  const s = String(v || '').trim()
  const m = s.match(/^(\d{10,})(@newsletter)?$/)
  return m ? `${m[1]}@newsletter` : null
}

const get = () => load()
function set(id) { save([id]); return [id] }
function add(id) { const l = load(); if (l.includes(id)) return null; l.push(id); save(l); return l }
function del(id) { const l = load().filter((x) => x !== id); save(l); return l }
function clear() { save([]) }

// daftar target akhir (minimal salah satu sumber terisi)
function targets() {
  const l = load()
  if (l.length) return l
  const g = normalize(global.idch)
  if (g) return [g]
  try {
    const cur = require('./channels').getCurrent()
    if (cur && cur.id) return [cur.id]
  } catch {}
  return []
}

module.exports = { normalize, get, set, add, del, clear, targets }
