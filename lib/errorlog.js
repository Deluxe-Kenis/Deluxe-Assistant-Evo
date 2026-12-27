// Catatan error fitur -> logs/error.js (teks rapi, siap disalin ke AI). Lihat: .error | .error file | .error clear
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'

const FILE = path.join(__dirname, '..', 'logs', 'error.js')
const MAX = 200 * 1024
const HEAD = '/* LOG ERROR — Haimiya MD — salin blok di bawah ini lalu tanyakan ke AI.\n   Hapus lewat perintah: .error clear */\n'
const stamp = () => new Date().toLocaleString('id-ID', { timeZone: global.timezone || 'Asia/Jakarta', hour12: false })
const safe = (v) => String(v).replace(/\*\//g, '* /')

function log(label, err, extra = {}) {
  try {
    fs.mkdirSync(path.dirname(FILE), { recursive: true })
    const stack = safe(err?.stack || err?.message || err)
    const info = Object.entries(extra).filter(([, v]) => v).map(([k, v]) => `${k}: ${safe(String(v).slice(0, 200))}`).join('\n')
    const block = `\n/* ──────────── ${stamp()} WIB ────────────\nFitur   : ${label}\n${info ? info + '\n' : ''}Error   :\n${stack}\n*/\n`
    let cur = ''
    try { cur = fs.readFileSync(FILE, 'utf8') } catch {}
    if (!cur) cur = HEAD
    cur += block
    if (cur.length > MAX) cur = HEAD + cur.slice(cur.length - MAX + HEAD.length).replace(/^[\s\S]*?(?=\n\/\* ─)/, '')
    fs.writeFileSync(FILE, cur)
  } catch {}
}
const read = () => { try { return fs.readFileSync(FILE, 'utf8') } catch { return '' } }
const clear = () => { try { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, HEAD); return true } catch { return false } }

const _exports = { log, read, clear, FILE }

export default _exports
export { _exports as 'module.exports' }
