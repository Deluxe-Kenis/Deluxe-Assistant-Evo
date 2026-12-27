// Jembatan fitur tambahan (folder haimiya/). Dipakai hanya kalau perintah tidak ada di plugins/, case.js, atau rzplus.
const fs = require('fs')
const path = require('path')
const ROOT = path.join(__dirname, '..', 'haimiya')
global.HM_ROOT = ROOT
global.HM_PLUGINS = path.join(__dirname, '..', 'plugins')
const hm = (p) => require(path.join(ROOT, p))

let state = null
const wrapped = new WeakMap()

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.name.startsWith('.') ? [] : e.isDirectory() ? walk(path.join(dir, e.name)) : e.name.endsWith('.hm.cjs') ? [path.join(dir, e.name)] : [])
}

function load() {
  if (state) return state
  let config;
  try { config = hm('config.js'); } catch { config = require('../haimiya-config.js'); }
  const cats = hm('lib/categories.js')
  const map = new Map(), hooks = [], found = [], failed = []
  global.__vanPlugins = () => [...new Set(map.values())]
  for (const file of walk(global.HM_PLUGINS).sort()) {
    try {
      const p = require(file)
      if (p?.hook === true) hooks.push(p)
      else if (typeof p?.run === 'function' && p.command) { p.category = cats.canon(p.category); found.push(p) }
    } catch (e) { failed.push(`${path.relative(global.HM_PLUGINS, file)}: ${String(e.message).split('\n')[0]}`) }
  }
  found.sort((a, b) => (a.__ported || 0) - (b.__ported || 0))
  for (const p of found) {
    for (const c of [].concat(p.command).map((x) => String(x).toLowerCase())) {
      if (p.__ported && !p.override && map.has(c)) continue
      map.set(c, p)
    }
  }
  console.log(`[haimiya] ${found.length} plugin tambahan dimuat, ${failed.length} gagal`)
  if (failed.length) console.log('[haimiya] contoh gagal:\n  ' + failed.slice(0, 5).join('\n  '))
  state = { config, map, hooks, failed }
  return state
}

// lapisan tampilan fitur tambahan dipasang di salinan socket, supaya balasan fitur base tidak berubah
function wrap(sock) {
  if (!wrapped.has(sock)) wrapped.set(sock, (async () => {
    const s = Object.create(sock)
    s.sendMessage = sock.sendMessage.bind(sock)
    s.__rawSend = s.sendMessage
    const { config } = load()
    for (const step of [() => hm('lib/richfix.js').install(s), () => hm('lib/thumb.js').install(), () => hm('lib/adapter/send.js').install(s, config)]) {
      try { await step() } catch (e) { console.error('[haimiya:wrap]', e.message) }
    }
    global.conn = s
    return s
  })())
  return wrapped.get(sock)
}

function attach(sock) {
  const { hooks } = load()
  sock.ev.on('connection.update', async ({ connection }) => {
    if (connection !== 'open') return
    const s = await wrap(sock)
    try { hm('lib/scheduler.js').startScheduler(s) } catch (e) { console.error('[haimiya:jadwal]', e.message) }
    for (const h of hooks) if (h.init) Promise.resolve().then(() => h.init(s)).catch((e) => console.error('[haimiya:init]', e.message))
  })
  sock.ev.on('group-participants.update', async (ev) => {
    const s = await wrap(sock)
    for (const h of hooks) if (h.onParticipants) { try { await h.onParticipants(s, ev) } catch (e) { console.error('[haimiya:member]', e.message) } }
  })
}

async function passive({ sock, msg, m, config: base }) {
  if ((sock.platform || 'whatsapp') !== 'whatsapp') return
  const { hooks, config } = load()
  const isOwner = m.fromMe || require('./access.js').isOwner([m.sender, ...m.altIds])
  if (!isOwner && base.get('mode') === 'self') return
  const s = await wrap(sock)
  const ctx = { sock: s, msg, from: m.chat, sender: m.sender, isGroup: m.isGroup, body: m.text, prefix: config.prefix, config, settings: { mode: 'public' }, isOwner }
  for (const h of hooks) {
    if (!h.passive) continue
    try { if (await h.passive(ctx)) break } catch (e) { console.error('[haimiya:passive]', e.message) }
  }
}

function menu(ctx, map) {
  const by = new Map()
  for (const [cmd, p] of map) {
    if (require('./loader.js').default.findPlugin(cmd)) continue // sudah ada di menu utama
    const k = String(p.category || 'lain').toLowerCase()
    if (!by.has(k)) by.set(k, [])
    by.get(k).push(cmd)
  }
  const want = ctx.text.trim().toLowerCase()
  if (by.has(want)) return ctx.reply(`*MENU ${want.toUpperCase()}*\n\n${by.get(want).sort().map((c) => ctx.prefix + c).join('\n')}`)
  return ctx.reply(`*HAIMIYA MD — FITUR LENGKAP*\n\n${[...by].sort().map(([k, v]) => `• ${ctx.prefix}menuhaimiya ${k} (${v.length})`).join('\n')}`)
}

async function dispatch(ctx) {
  const { sock, m, command, args, prefix, isOwner, isPremium, reply } = ctx
  if (ctx.platform !== 'whatsapp') return false
  const { map, config } = load()
  if (command === 'menuhaimiya') { await menu(ctx, map); return true }
  const plugin = map.get(command)
  if (!plugin) return false
  config.prefix = global.__prefix = prefix
  const only = config.mess.only
  if (plugin.owner && !isOwner) { await reply(only.owner); return true }
  if ((plugin.group || plugin.admin || plugin.botAdmin) && !m.isGroup) { await reply(only.group); return true }
  if (plugin.premium && !isPremium) { await reply('Fitur ini khusus premium.'); return true }
  const s = await wrap(sock)
  const msg = m.msg
  const react = (e = '⏳') => s.sendMessage(m.chat, { react: { text: e, key: msg.key } }).catch(() => {})
  const hctx = {
    sock: s, msg, from: m.chat, sender: m.sender, isGroup: m.isGroup, isOwner, isPremium,
    body: m.text, args, text: args.join(' '), command, prefix, config,
    settings: { mode: 'public' }, saveSettings: () => {}, plugins: [...new Set(map.values())],
    reloadPlugins: () => { state = null; const r = load(); return { loaded: r.map.size, failed: r.failed } },
    react, reply: (text) => s.sendMessage(m.chat, { text: String(text) }, { quoted: msg })
  }
  if (m.isGroup) {
    try {
      const i = await hm('lib/utils.js').getGroupInfo(sock, m.chat, m.sender)
      Object.assign(hctx, { groupMetadata: i.metadata, isAdmin: i.isAdmin, isBotAdmin: i.isBotAdmin })
    } catch (e) { console.error('[haimiya:grup]', e.message) }
  }
  if (plugin.admin && !hctx.isAdmin && !isOwner) { await reply(only.admin); return true }
  if (plugin.botAdmin && !hctx.isBotAdmin) { await reply(only.badmin); return true }
  await plugin.run(hctx)
  return true
}

module.exports = { load, attach, passive, dispatch }
