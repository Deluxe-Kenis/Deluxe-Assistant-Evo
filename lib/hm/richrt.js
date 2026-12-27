// cr: rzplus md saca — runtime kecil untuk kartu "live" Rzplus (hasil konversi dari lib/kernel/plugins/rich) di reze-md.
// Tiap file plugin berisi `libs` (modul bawaan, di-bundle) + `feature` (kode fitur). Modul relatif ('../../lib/x') dicari di `libs`,
// sisanya memakai require biasa. Konteks run() dibentuk dari konteks handler reze-md.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname

import path from 'path'
// beberapa kartu membaca file HTML-nya lewat global.kRichDir (lib/hm/richhtml)
global.kRichDir = global.kRichDir || path.join(__dirname, 'richhtml')

function loadFeature(feature, libs) {
  const cache = new Map()
  const req = (p) => {
    const key = String(p).replace(/^(\.\.?\/)+(lib\/)?/, '')
    const fn = libs && libs[key]
    if (fn) {
      if (!cache.has(key)) {
        const mod = { exports: {} }
        cache.set(key, mod) // daftar dulu supaya require melingkar aman
        fn(mod, mod.exports, req)
      }
      return cache.get(key).exports
    }
    return require(p)
  }
  const mod = { exports: {} }
  feature(mod, mod.exports, req)
  return mod.exports
}

// pesan "m" gaya Rzplus dari konteks reze-md
function makeM(ctx) {
  const { m, msg, reply } = ctx
  return Object.assign({}, m, { key: msg.key, message: msg.message, pushName: m.pushName || '', reply })
}

function plugin(name, feature, libs, alias = []) {
  const impl = loadFeature(feature, libs)
  return {
    name,
    alias,
    impl, // dipakai plugin lain yang butuh fungsi di dalam kartu ini (mis. dmp3 -> musikbot)
    category: 'rich',
    desc: impl.desc || 'Kartu rich HTML',
    owner: !!impl.owner || !!impl.isOwner,
    group: !!impl.group || !!impl.isGroup,
    async run(ctx) {
      const m = makeM(ctx)
      const pushname = (ctx.m.pushName && ctx.m.pushName !== 'Unknown' ? ctx.m.pushName : '') || ''
      return impl.run({
        sock: ctx.sock, m, body: ctx.m.text, budy: ctx.m.text, text: ctx.text, q: ctx.text, args: ctx.args,
        command: ctx.command, prefix: ctx.prefix, usedPrefix: ctx.prefix, pushname, pushName: pushname,
        reply: ctx.reply, from: ctx.m.chat, isGroup: ctx.isGroup, isOwner: ctx.isOwner, isCreator: ctx.isOwner,
        isPremium: !!ctx.isPremium, isAdmins: !!ctx.isAdmin
      })
    }
  }
}

const _exports = { plugin, loadFeature }

export default _exports
export { _exports as 'module.exports' }
