// Cukup sebut nama artis/band: ambil lagu-lagu teratasnya (YouTube) untuk mengisi slot yang kosong
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
async function topTracks(name, need, exclude = []) {
  try {
    const yts = require('yt-search')
    const clean = (t) => String(t || '').replace(/\s*[\(\[][^\)\]]*[\)\]]/g, ' ').replace(/\s*(official|lyrics?|lirik|video|audio|mv|hd)\b.*$/i, '').replace(/\s+/g, ' ').trim()
    const norm = (t) => clean(t).toLowerCase().replace(/[^a-z0-9]+/g, '')
    const seen = new Set(exclude.map(norm))
    const out = []
    const res = (await yts(`${name} official audio lagu`)).videos || []
    for (const v of res) {
      const sec = Number(v.seconds) || 0
      if (sec < 90 || sec > 480) continue
      if (/live|cover|reaction|karaoke|compilation|full album|playlist|jedag|remix|nightcore/i.test(v.title)) continue
      const t = clean(v.title)
      const key = norm(t)
      if (!t || !key || seen.has(key)) continue
      seen.add(key)
      out.push(t.toLowerCase().includes(String(name).toLowerCase()) ? t : `${name} ${t}`)
      if (out.length >= need) break
    }
    return out
  } catch (e) { console.warn('[poster] topTracks:', e.message); return [] }
}

const _exports = { topTracks }

export default _exports
export { _exports as 'module.exports' }
