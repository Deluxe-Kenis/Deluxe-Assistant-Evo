// Saluran Dev — tampil di menu teks (lib/menu.js). Link TERKUNCI: dijaga sidik jari SHA-256 (+ salinan di index.js)
// dan dicek saat start. Diubah / dihapus dari menu -> bot berhenti (kode SCNY).
const __dirname = import.meta.dirname
import crypto from 'crypto'
import fs from 'fs'
import path from 'path'

const URL = 'https://whatsapp.com/channel/0029VbEmUBs60eBazYmWWr0o'
const LOCK_HASH = 'dd3e97a31ac317f96b49c6d400885292393d0a4146fd101c5cc13f2e30e05737'
const sha = (s) => crypto.createHash('sha256').update(String(s)).digest('hex')

// expected = salinan sidik jari dari index.js; menuFile = pastikan menu masih memanggil notice()
function verify(expected = LOCK_HASH) {
  let ok = sha(URL) === LOCK_HASH && LOCK_HASH === expected
  if (ok) {
    try { ok = /devchannel['"]\)\.notice\(|devchannel\.notice\(/.test(fs.readFileSync(path.join(__dirname, 'menu.js'), 'utf8')) } catch { ok = false }
  }
  if (!ok) {
    const e = new Error('SCNY 20363422340494911 — link/tampilan saluran Dev diubah atau dihapus')
    e.code = '20363422340494911'
    throw e
  }
  return true
}

const url = () => { verify(); return URL }

// teks yang ditempel di menu
function notice(smallcaps = (s) => s) {
  verify()
  return `📢 *${smallcaps('jangan lupa join saluran dev')}*\n> ${URL}`
}

const _exports = { url, notice, verify, LOCK_HASH }

export default _exports
export { _exports as 'module.exports' }
