// Input tertunda: tap fitur di .menu -> bot minta teks / media -> pesan berikutnya dari user yang sama
// otomatis dijalankan sebagai perintah itu (tanpa mengetik .brat dst).
//  - kindOf(plugin): 'text' | 'media' | 'any' | null (null = langsung jalan tanpa input). Dibaca dari plugin.usage
//    (<...> = butuh teks; kata gambar/foto/video/stiker/reply/kirim = butuh media). Plugin boleh menimpa: input: 'text' | 'media' | 'any' | false
//  - set/clear/get: status per user per chat, kedaluwarsa otomatis (TTL).
//  - intercept(m, prefixes): dipanggil handler SEBELUM parsing perintah; mengisi m.text jadi "<prefix><perintah> <teks>".
const TTL = 5 * 60 * 1000
const MAX = 500
const MEDIA = new Set(['imageMessage', 'videoMessage', 'stickerMessage', 'audioMessage', 'documentMessage'])
const store = new Map()

const keyOf = (chat, sender) => `${chat}|${String(sender).split('@')[0].split(':')[0]}`
const idsOf = (m) => [m.sender, ...(m.altIds || [])]

// Deteksi dari isi plugin.run (dipakai kalau plugin tidak punya usage): cek "if (!text)" dkk dan pemakaian media
const TEXT_SRC = /if\s*\(\s*!\s*(?:text|input|query|clean|prompt|q|url|link|teks|nama|name|target|keyword|kata|args\[0\]|args\.length)\b|if\s*\(\s*!\s*(?:text|input|query)\s*\.trim\(|args\.length\s*<\s*1|!\s*args\.join/
const MEDIA_SRC = /\.download\(|mediaOf\(|imageSource\(|getMedia\(|\bm\.isImage\b|imageMessage|videoMessage|stickerMessage|quoted\??\.type/
const cache = new WeakMap()

function srcKind(plugin) {
  if (typeof plugin.run !== 'function') return null
  let src = ''
  try { src = Function.prototype.toString.call(plugin.run) } catch { return null }
  const text = TEXT_SRC.test(src), media = MEDIA_SRC.test(src)
  return text && media ? 'any' : media ? 'media' : text ? 'text' : null
}

function kindOf(plugin) {
  if (!plugin) return null
  if (plugin.input === false) return null
  if (['text', 'media', 'any'].includes(plugin.input)) return plugin.input
  if (cache.has(plugin)) return cache.get(plugin)
  const u = typeof plugin.usage === 'string' ? plugin.usage : ''
  let kind
  if (u) {
    const text = u.includes('<')
    const media = /gambar|foto|video|stiker|sticker|reply|kirim|media/i.test(u)
    kind = text && media ? 'any' : media ? 'media' : text ? 'text' : srcKind(plugin)
  } else kind = srcKind(plugin)
  cache.set(plugin, kind)
  return kind
}

function sweep() {
  const now = Date.now()
  for (const [k, v] of store) if (v.exp <= now) store.delete(k)
  while (store.size > MAX) store.delete(store.keys().next().value)
}

function set(m, entry) {
  sweep()
  for (const id of idsOf(m)) store.delete(keyOf(m.chat, id))
  store.set(keyOf(m.chat, m.sender), { ...entry, exp: Date.now() + TTL })
}

function find(m) {
  sweep()
  for (const id of idsOf(m)) { const k = keyOf(m.chat, id); if (store.has(k)) return [k, store.get(k)] }
  return [null, null]
}

function clear(m) {
  let n = 0
  for (const id of idsOf(m)) if (store.delete(keyOf(m.chat, id))) n++
  return n > 0
}

const hasMedia = (m) => MEDIA.has(m.type) || !!(m.quoted && MEDIA.has(m.quoted.type))

function intercept(m, prefixes) {
  const [k, p] = find(m)
  if (!p) return false
  const text = String(m.text || '')
  if ([].concat(prefixes || ['.']).some((x) => text.startsWith(x))) { store.delete(k); return false } // user mengetik perintah lain = batal
  const media = hasMedia(m)
  if (p.kind === 'text' && !text) return false
  if (p.kind === 'media' && !media) return false
  if (p.kind === 'any' && !text && !media) return false
  store.delete(k)
  m.text = `${p.prefix}${p.cmd}${text ? ' ' + text : ''}`
  return true
}

const _exports = { kindOf, set, clear, intercept, TTL }

export default _exports
export { _exports as 'module.exports' }
