// Data user yang sudah .daftar. Disimpan di database/users.json
//   { '628xx': { name, age, regAt } }
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import _m71 from './util.js'
const { digits } = _m71
const FILE = path.join(__dirname, '..', 'database', 'users.json')

function read() {
  try { const o = JSON.parse(fs.readFileSync(FILE, 'utf8')); return o && typeof o === 'object' ? o : {} } catch { return {} }
}
function write(o) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true })
  fs.writeFileSync(FILE, JSON.stringify(o, null, 2))
}

const key = (ids) => digits(String([].concat(ids)[0] || '').split('@')[0])

function isRegistered(ids) {
  const u = read(), nums = [].concat(ids).map((id) => digits(String(id).split('@')[0]))
  return nums.some((n) => n && n in u)
}
function get(ids) {
  const u = read(), nums = [].concat(ids).map((id) => digits(String(id).split('@')[0]))
  const n = nums.find((x) => x && x in u)
  return n ? { num: n, ...u[n] } : null
}
function register(ids, data) {
  const o = read(), k = key(ids)
  if (!k) return null
  o[k] = { ...data, regAt: Date.now() }
  write(o)
  return o[k]
}
function unregister(ids) {
  const o = read(), k = key(ids)
  if (!k || !(k in o)) return false
  delete o[k]; write(o); return true
}
function list() { return Object.entries(read()) }

const _exports = { isRegistered, get, register, unregister, list }

export default _exports
export { _exports as 'module.exports' }
