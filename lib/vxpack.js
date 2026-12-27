// Jembatan ke paket fitur tambahan di lib/vxk (ESM). Dimuat baru saat salah satu fiturnya dipakai.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import path from 'path'
import _m89 from 'url'
const { pathToFileURL } = _m89

let mod = null
let loading = null
function load() {
  if (!loading) {
    const config = require('./config')
    // harus diisi sebelum runtime dimuat supaya namanya ikut Haimiya
    global.namebot = global.namebot || config.get('botName') || 'Haimiya MD'
    loading = import(pathToFileURL(path.join(__dirname, 'vxk', 'bridge.js')).href)
      .then((m) => (mod = m))
      .catch((e) => { loading = null; throw e })
  }
  return loading
}

async function isAdmin(sock, m) {
  if (!m.isGroup) return false
  try {
    const meta = await sock.groupMetadata(m.chat)
    const me = new Set([m.sender, ...(m.altIds || [])].map((x) => String(x).split('@')[0].split(':')[0]))
    return meta.participants.some((p) => p.admin && [p.id, p.lid, p.phoneNumber].filter(Boolean).some((x) => me.has(String(x).split('@')[0].split(':')[0])))
  } catch { return false }
}

async function run(rel, ctx) {
  let rt
  try { rt = await load() } catch (e) {
    throw new Error(`Paket fitur tambahan gagal dimuat: ${e.message}\nJalankan "npm install" lalu restart bot.`)
  }
  await rt.runCommand(ctx.sock, ctx.msg, {
    rel, command: ctx.command, text: ctx.text, prefix: ctx.prefix, body: ctx.body,
    isOwner: ctx.isOwner, isPremium: ctx.isPremium, isAdmin: await isAdmin(ctx.sock, ctx.m)
  })
}

// jawaban game yang diketik tanpa prefix; tidak melakukan apa-apa kalau paket belum pernah dipakai
async function passive(sock, msg, m, owner) {
  if (!mod) return
  await mod.runPassive(sock, msg, { prefix: '.', body: m.text, isOwner: owner, isPremium: owner })
}

const _exports = { run, passive }

export default _exports
export { _exports as 'module.exports' }
