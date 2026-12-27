const __dirname = import.meta.dirname

import fs from 'fs'
import path from 'path'
import config from './config.js'
const ROOT = path.join(__dirname, '..')
const FALLBACK = './assets/thumbnail.jpg'
let cache = { key: null, buf: null, at: 0 }

function readLocal(p) {
  try { return fs.readFileSync(path.resolve(ROOT, p)) } catch { return null }
}

// Devuelve el Buffer de la imagen thumbnail (o null si no existe)
async function getThumb() {
  const src = String(config.get('thumbnail') || '').trim()
  if (!src) return null
  if (/^https?:\/\//i.test(src)) {
    if (cache.key === src && cache.buf && Date.now() - cache.at < 10 * 60 * 1000) return cache.buf
    try {
      const r = await fetch(src)
      if (!r.ok) throw new Error('HTTP ' + r.status)
      const buf = Buffer.from(await r.arrayBuffer())
      cache = { key: src, buf, at: Date.now() }
      return buf
    } catch (e) {
      console.warn('[thumb] error al obtener la URL del thumbnail:', e.message)
      return cache.key === src && cache.buf ? cache.buf : readLocal(FALLBACK)
    }
  }
  return readLocal(src) || readLocal(FALLBACK)
}

const _exports = { getThumb }

export default _exports
export { _exports as 'module.exports' }
