// Balasan teks perintah otomatis jadi kartu RICH HTML saat .uimode rich (port dari Haimiya MD bot.js + lib/richui.js).
//  - install(sock): membungkus sock.sendMessage. HANYA balasan yang keluar dari dalam perintah (run) yang dijadikan kartu;
//    pesan lain (welcome, antilink, broadcast, dll) tetap teks biasa.
//  - run(ctx, plugin, fn): menjalankan fn dengan konteks perintah supaya kartu tahu judul/kategori/ikon perintahnya.
//  - Gagal bikin/kirim kartu -> otomatis teks biasa. Mode text -> tidak ada yang berubah.
//  Perintah yang tetap teks: daftar OPTS.plain engine (base64, hash, qr, tourl, ...) + global.uiPlain di settings.js.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import config from './config.js'
import uimode from './uimode.js'

let rich = null
const engine = () => rich || (rich = require('./rich-rvo/richui.cjs'))

function install(sock) {
  if (!sock || sock.__uirich || typeof sock.relayMessage !== 'function') return sock
  sock.__uirich = true
  try {
    const plain = sock.sendMessage.bind(sock)
    const r = engine()
    r.install(sock, { prefix: config.get('prefix') || '.', mess: config.get('mess') || {} }) // sock.sendMessage -> versi kartu
    const carded = sock.sendMessage
    sock.sendMessage = (jid, content, options) => {
      let inCommand = false
      try { inCommand = !!(r.current() && r.current().command) } catch {}
      return (inCommand && uimode.isRich() ? carded : plain)(jid, content, options)
    }
  } catch (e) { console.log('[UIRICH] gagal dipasang, balasan tetap teks:', e.message) }
  return sock
}

function metaOf(ctx, plugin) {
  const r = engine()
  const names = [...new Set([].concat(plugin && plugin.alias || [], plugin && plugin.command || [], plugin && plugin.name || [], ctx.command).map((x) => String(x).toLowerCase()))]
  const category = (plugin && plugin.category) || 'tools'
  let icon = ''
  try { icon = require('./hm/menuicons').cmdIcon(plugin || { name: ctx.command }, category) } catch {}
  return {
    t0: Date.now(), name: ctx.pushname || '', number: String(ctx.sender || '').split('@')[0].split(':')[0],
    category, command: ctx.command, body: ctx.body,
    title: String((plugin && plugin.name) || ctx.command).replace(/[-_]+/g, ' '), icon,
    plain: names.some((n) => r.OPTS.plain.has(n)),
    desc: (plugin && (plugin.desc || plugin.description)) || '', usage: (plugin && plugin.usage) || '', aliases: names,
    isGroup: !!ctx.isGroup, isOwner: !!ctx.isOwner, owner: !!(plugin && plugin.owner), admin: !!(plugin && plugin.admin),
    group: !!(plugin && plugin.group), botAdmin: !!(plugin && plugin.botAdmin), groupName: ''
  }
}

function run(ctx, plugin, fn) {
  return require('./uibutton').run(ctx, () => runRich(ctx, plugin, fn))
}

async function runRich(ctx, plugin, fn) {
  if (!uimode.isRich() || ctx.platform !== 'whatsapp' || !ctx.sock || !ctx.sock.__uirich) return fn()
  let meta
  try { meta = metaOf(ctx, plugin) } catch { return fn() }
  return engine().run(meta, fn)
}

const _exports = { install, run }

export default _exports
export { _exports as 'module.exports' }
