// cr: haimiya md saca
// Gambar welcome/goodbye kustom per grup (.setwelcome/.setgoodbye + gambar). Disimpan di database/welcome-img/<jid>.img
'use strict'
const fs = require('fs')
const path = require('path')

const DIR = path.join(__dirname, '..', 'database', 'welcome-img')
const file = (jid, kind = 'welcome') => path.join(DIR, String(jid).replace(/[^a-zA-Z0-9._-]/g, '_') + (kind === 'goodbye' ? '.bye' : '') + '.img')

function save(jid, buf, kind) {
  fs.mkdirSync(DIR, { recursive: true })
  fs.writeFileSync(file(jid, kind), buf)
}
function get(jid, kind) {
  try { const f = file(jid, kind); return fs.existsSync(f) ? f : null } catch { return null }
}
function clear(jid, kind) {
  try { const f = file(jid, kind); if (fs.existsSync(f)) { fs.unlinkSync(f); return true } } catch {}
  return false
}
module.exports = { save, get, clear, file }
