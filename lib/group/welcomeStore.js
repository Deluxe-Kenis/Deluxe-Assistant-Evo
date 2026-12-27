// Pengaturan welcome/goodbye per grup. Disimpan di database/welcome.json
//   { '<group-jid>': { on: true, welcome: '...', goodbye: '...' } }
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
const FILE = path.join(__dirname, '..', '..', 'database', 'welcome.json')

function read() {
  try { const o = JSON.parse(fs.readFileSync(FILE, 'utf8')); return o && typeof o === 'object' ? o : {} } catch { return {} }
}
function write(o) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true })
  fs.writeFileSync(FILE, JSON.stringify(o, null, 2))
}
function get(jid) { return read()[jid] || { on: false } }
function set(jid, patch) {
  const o = read()
  o[jid] = { ...get(jid), ...patch }
  write(o)
  return o[jid]
}
const _exports = { get, set }

export default _exports
export { _exports as 'module.exports' }
