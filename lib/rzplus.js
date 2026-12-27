// Jembatan Haimiya MD -> Haimiya MD. Perintah yang TIDAK ada di Haimiya (plugins/ maupun case.js)
// diteruskan ke plugin Rzplus di folder ./rzplus. Perintah bawaan Haimiya selalu menang.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'

const ROOT = path.join(__dirname, '..', 'rzplus')
const PLUGINS = path.join(ROOT, 'plugins')
const hm = (p) => require(path.join(ROOT, p))

let state = null

// settings.js Rzplus menimpa banyak global.*, jadi nilai milik Haimiya disimpan lalu dikembalikan
function loadConfig() {
  const snap = Object.keys(global).map((k) => [k, Object.getOwnPropertyDescriptor(global, k)])
  const owners = [].concat(global.owner || [])
  const name = global.ownerName
  try {
    hm('lib/polyfill')
    hm('settings.js')
    global.ownernumber = owners[0] || ''
    global.owner = owners.slice(1)
    if (name) global.ownername = name
    global.prefix = '.'
    return hm('config.js')
  } finally {
    for (const [k, d] of snap) if (d.writable && d.configurable) global[k] = d.value
  }
}

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.name.startsWith('.')) return []
    const full = path.join(dir, e.name)
    return e.isDirectory() ? walk(full) : e.name.endsWith('.js') ? [full] : []
  })
}

// Keadaan 'mati': tidak ada perintah tambahan, bot Haimiya tetap jalan normal
function disabled(why) {
  if (why) console.log(`[rzplus] dinonaktifkan: ${why}`)
  return { config: { prefix: '.' }, map: new Map(), hooks: [], socks: new WeakMap() }
}

function init() {
  if (state) return state
  if (global.rzplusBridge === false) return (state = disabled('global.rzplusBridge = false'))
  if (!fs.existsSync(PLUGINS)) return (state = disabled('folder rzplus/ tidak ada (versi lite)'))
  try { state = build() } catch (e) { state = disabled('gagal dimuat — ' + String(e && e.message).split('\n')[0]) }
  return state
}

function build() {
  const config = loadConfig()
  const cats = hm('lib/categories.js')
  const found = []
  const hooks = []
  const failed = []
  for (const full of walk(PLUGINS).sort()) {
    try {
      const p = require(full)
      if (p?.hook === true) hooks.push(p)
      else if (typeof p?.run === 'function' && p.command) {
        p.category = cats.canon(p.category)
        found.push(p)
      }
    } catch (e) {
      failed.push(`${path.relative(PLUGINS, full)}: ${String(e.message).split('\n')[0]}`)
    }
  }
  // urutan prioritas sama dengan bot.js Rzplus
  found.sort((a, b) => (a.__ported || 0) - (b.__ported || 0))
  const map = new Map()
  for (const p of found) {
    let cmds = [].concat(p.command).map((c) => String(c).toLowerCase())
    if (p.__ported && !p.override) cmds = cmds.filter((c) => !map.has(c))
    for (const c of cmds) map.set(c, p)
  }
  if (failed.length) { try { fs.writeFileSync(path.join(ROOT, 'plugin-errors.log'), failed.join('\n')) } catch {} }
  console.log(`[rzplus] ${map.size} perintah dimuat, ${failed.length} file gagal${failed.length ? ' (lihat rzplus/plugin-errors.log)' : ''}`)
  return { config, map, hooks, socks: new WeakMap() }
}

// Salinan sock: pembungkus pengirim milik Rzplus tidak boleh mengubah sock Haimiya
async function wrapSock(sock) {
  const { socks } = init()
  if (!socks.has(sock)) {
    const s = Object.create(sock)
    s.sendMessage = sock.sendMessage.bind(sock)
    s.__rawSend = s.sendMessage
    global.conn = global.mainSock = s
    socks.set(sock, hm('lib/adapter/send.js').install(s).then(() => s).catch((e) => { console.error('[rzplus:send]', e.message); return s }))
  }
  return socks.get(sock)
}

// pesan tanpa prefix (jawaban game dsb.)
async function passive(sock, m, { isOwner }) {
  const { hooks, config } = init()
  if (!hooks.length) return
  let hsock
  try { hsock = await wrapSock(sock) } catch (e) { return console.error('[rzplus:passive]', e.message) }
  const ctx = { sock: hsock, msg: m.msg, from: m.chat, sender: m.sender, isGroup: m.isGroup, body: m.text, prefix: config.prefix, config, settings: { mode: 'public' }, isOwner }
  for (const h of hooks) {
    if (typeof h.passive !== 'function') continue
    try { if (await h.passive(ctx)) return } catch (e) { console.error('[rzplus:hook]', h.name, e.message) }
  }
}

function menu(ctx, map) {
  const byCat = new Map()
  for (const [cmd, p] of map) {
    if (!byCat.has(p.category)) byCat.set(p.category, [])
    byCat.get(p.category).push(cmd)
  }
  const want = String(ctx.text || '').trim().toLowerCase()
  if (byCat.has(want)) return ctx.reply(`*MENU ${want.toUpperCase()}*\n\n${byCat.get(want).sort().map((c) => ctx.prefix + c).join('\n')}`)
  const list = [...byCat].sort().map(([k, v]) => `• ${ctx.prefix}menuplus ${k} (${v.length})`)
  return ctx.reply(`*FITUR TAMBAHAN*\n\n${list.join('\n')}`)
}

async function dispatch(ctx) {
  const { sock, m, command, args, prefix, isOwner, isPremium, reply } = ctx
  if (ctx.platform !== 'whatsapp') return false
  const { map, config } = init()
  if (!map.size) return false
  if (command === 'menuplus') { await menu(ctx, map); return true }
  const plugin = map.get(command)
  if (!plugin) return false

  config.prefix = global.__prefix = prefix
  const only = config.mess?.only || {}
  if (plugin.owner && !isOwner) { await reply(only.owner || 'Khusus owner.'); return true }
  if ((plugin.group || plugin.admin || plugin.botAdmin) && !m.isGroup) { await reply(only.group || 'Khusus grup.'); return true }
  if (plugin.premium && !isPremium) { await reply('Fitur ini khusus premium.'); return true }

  const hsock = await wrapSock(sock)
  const msg = m.msg
  const hctx = {
    sock: hsock, msg, from: m.chat, sender: m.sender, isGroup: m.isGroup, isOwner, isPremium,
    body: m.text, args, text: args.join(' '), command, prefix, config,
    settings: { mode: 'public' }, saveSettings: () => {},
    plugins: [...new Set(map.values())], reloadPlugins: () => ({ loaded: map.size, failed: [] }),
    react: (emoji = '⏳') => hsock.sendMessage(m.chat, { react: { text: emoji, key: msg.key } }).catch(() => {}),
    reply: (text) => hsock.sendMessage(m.chat, { text }, { quoted: msg })
  }
  if (m.isGroup) {
    try {
      const info = await hm('lib/utils.js').getGroupInfo(sock, m.chat, m.sender)
      Object.assign(hctx, { groupMetadata: info.metadata, isAdmin: info.isAdmin, isBotAdmin: info.isBotAdmin })
    } catch (e) { console.error('[rzplus:group]', e.message) }
  }
  if (plugin.admin && !hctx.isAdmin && !isOwner) { await reply(only.admin || 'Khusus admin.'); return true }
  if (plugin.botAdmin && !hctx.isBotAdmin) { await reply(only.badmin || 'Jadikan bot admin dulu.'); return true }

  await plugin.run(hctx)
  return true
}

const _exports = { init, dispatch, passive }

export default _exports
export { _exports as 'module.exports' }
