// Penjaga lib/autojoin.js: bot tidak menyala kalau file itu diubah / hilang.
const __dirname = import.meta.dirname
import crypto from 'crypto'
import fs from 'fs'
import path from 'path'
const EXPECTED = '9e71463b4aa53f23d9bc7c6692b375810cfb3cd5ce0d44803c4a77521fe9f002'

function check() {
  let hash = ''
  try { hash = crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname, 'autojoin.js'), 'utf8').replace(/\r\n/g, '\n')).digest('hex') } catch {}
  if (hash !== EXPECTED) throw new Error('[LOCK] lib/autojoin.js diubah / hilang. Auto-follow saluran dikunci.')
}

const _exports = { check }

export default _exports
export { _exports as 'module.exports' }
