// Fitur AI hasil port dari bot Haimiya. Kode aslinya ada di folder /rzai, file ini cuma penghubung.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'

const RZAI = path.join(__dirname, '..', '..', 'rzai')
const DIR = path.join(RZAI, 'plugins', 'ai')

// settings.js Haimiya menimpa global.* (nama bot, owner, apikey) -> kembalikan punya Haimiya
const before = Object.getOwnPropertyNames(global)
  .filter((k) => { const d = Object.getOwnPropertyDescriptor(global, k); return d.enumerable && d.writable })
  .map((k) => [k, global[k]])
require(path.join(RZAI, 'config'))
for (const [k, v] of before) {
  if (global[k] === v) continue
  const isMap = (x) => x && Object.getPrototypeOf(x) === Object.prototype
  // apiKeys/APIs digabung: isian Haimiya menang, yang kosong diisi dari Rzai
  global[k] = isMap(v) && isMap(global[k])
    ? { ...global[k], ...Object.fromEntries(Object.entries(v).filter(([, x]) => x)) }
    : v
}

// premium & limit ikut sistem Haimiya, bukan sistem Rzai
const premium = new Set()
require(path.join(RZAI, 'lib', 'engine', 'engine5-owner')).isPremium = (jid) => premium.has(jid)
Object.assign(require(path.join(RZAI, 'lib', 'limit')), { lack: () => null, spend: () => {} })

const out = []
for (const file of fs.readdirSync(DIR).filter((f) => f.endsWith('.js')).sort()) {
  try {
    const p = require(path.join(DIR, file))
    out.push({
      name: p.command[0],
      command: p.command,
      category: 'ai',
      desc: p.desc,
      limit: true,
      owner: p.owner,
      group: p.group,
      run: (ctx) => {
        if (ctx.isPremium) premium.add(ctx.sender); else premium.delete(ctx.sender)
        return p.run(ctx)
      }
    })
  } catch (e) {
    console.error('[rzai-ai] gagal load', file, '-', e.message)
  }
}
export default out
