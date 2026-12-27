// Baca nilai: database/config.json (override dari chat) -> global.* dari settings.js
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
const FILE = path.join(__dirname, '..', 'database', 'config.json')

function readAll() {
  try { return JSON.parse(fs.readFileSync(FILE, 'utf8')) } catch { return {} }
}
function writeAll(obj) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true })
  fs.writeFileSync(FILE, JSON.stringify(obj, null, 2))
}
function get(key) {
  const o = readAll()
  return o[key] !== undefined ? o[key] : global[key]
}
function set(key, value) { const o = readAll(); o[key] = value; writeAll(o) }
function unset(key) { const o = readAll(); delete o[key]; writeAll(o) }

const _exports = { get, set, unset }

export default _exports
export { _exports as 'module.exports' }
