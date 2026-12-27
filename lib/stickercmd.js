// Sticker = shortcut command (gaya reze: setcmd / listcmd / delcmd / lockcmd).
// Disimpan di database/stickercmd.json: { '<sha256-base64>': { text, creator, at, locked } }
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
const { normalizeMessageContent } = require('@whiskeysockets/baileys')
const FILE = path.join(__dirname, '..', 'database', 'stickercmd.json')

function read() {
  try { const o = JSON.parse(fs.readFileSync(FILE, 'utf8')); return o && typeof o === 'object' ? o : {} } catch { return {} }
}
function write(o) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true })
  fs.writeFileSync(FILE, JSON.stringify(o, null, 2))
}

// hash stiker dari isi pesan (pesan masuk atau pesan yang di-reply)
function hashOf(message) {
  try {
    const sha = normalizeMessageContent(message)?.stickerMessage?.fileSha256
    if (!sha || !sha.length) return null
    return Buffer.from(sha).toString('base64')
  } catch { return null }
}

const get = (hash) => read()[hash] || null
function set(hash, data) { const o = read(); o[hash] = { locked: false, ...(o[hash] || {}), ...data, at: Date.now() }; write(o); return o[hash] }
function del(hash) { const o = read(); if (!(hash in o)) return false; delete o[hash]; write(o); return true }
function setLock(hash, locked) { const o = read(); if (!(hash in o)) return false; o[hash].locked = !!locked; write(o); return true }
const list = () => Object.entries(read())

const _exports = { hashOf, get, set, del, setLock, list }

export default _exports
export { _exports as 'module.exports' }
