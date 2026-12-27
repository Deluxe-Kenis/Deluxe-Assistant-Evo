// cr: rzplus md saca
// Helper API izzxd (https://api.izzxd.my.id). Kunci: global.izzxdkey di settings.js.
// Respon API bisa berupa JSON (berisi link) atau langsung file — keduanya ditangani di sini.

import axios from 'axios'

const BASE = 'https://api.izzxd.my.id'

function toText(v) {
  if (v == null) return ''
  if (typeof v === 'string') return v.trim()
  if (typeof v === 'number' || typeof v === 'boolean') return String(v)
  if (v instanceof Error) return v.message || String(v)
  if (typeof v === 'object') {
    for (const k of ['message', 'error', 'msg', 'detail', 'reason']) {
      const t = toText(v[k])
      if (t) return t
    }
    try { return JSON.stringify(v).slice(0, 300) } catch { return 'Respon tidak dikenali' }
  }
  return String(v)
}

// cari URL unduhan di dalam JSON (result/data bisa string atau object)
function findUrl(o, depth = 0) {
  if (!o || depth > 4) return ''
  if (typeof o === 'string') return /^https?:\/\//i.test(o) ? o : ''
  if (typeof o !== 'object') return ''
  for (const k of ['download_url', 'downloadUrl', 'download', 'url', 'link', 'apk', 'zip', 'file']) {
    const u = findUrl(o[k], depth + 1)
    if (u) return u
  }
  for (const k of ['result', 'data']) {
    const u = findUrl(o[k], depth + 1)
    if (u) return u
  }
  return ''
}

// GET ke endpoint izzxd. Mengembalikan { buffer, contentType, json, url }
async function call(path, params = {}, timeout = 180000) {
  const apikey = global.izzxdkey
  if (!apikey) throw new Error('API key izzxd belum diisi. Isi *global.izzxdkey* di settings.js.')
  const res = await axios.get(BASE + path, {
    params: { ...params, apikey },
    responseType: 'arraybuffer',
    timeout,
    maxContentLength: 200 * 1024 * 1024,
    validateStatus: () => true
  })
  const contentType = String(res.headers['content-type'] || '').toLowerCase()
  const buf = Buffer.from(res.data)
  let json = null
  if (contentType.includes('json') || (buf[0] === 0x7b && buf.length < 200000)) {
    try { json = JSON.parse(buf.toString('utf8')) } catch {}
  }
  if (res.status >= 400 || (json && (json.status === false || json.success === false))) {
    throw new Error(toText(json?.error) || toText(json?.message) || toText(json) || `HTTP ${res.status}`)
  }
  return { buffer: buf, contentType, json, url: json ? findUrl(json) : '' }
}

// unduh file dari link hasil API
async function download(url, timeout = 180000) {
  const res = await axios.get(url, { responseType: 'arraybuffer', timeout, maxContentLength: 200 * 1024 * 1024 })
  return Buffer.from(res.data)
}

function errMessage(err) {
  const status = err?.response?.status
  const d = err?.response?.data
  let msg = ''
  if (typeof d === 'string' && d) msg = /<html|<!doctype/i.test(d) ? `Server API mengembalikan halaman error${status ? ` (HTTP ${status})` : ''}` : d.slice(0, 200)
  if (!msg) msg = toText(err?.message) || 'Error tidak dikenali'
  return msg
}

const _exports = { call, download, findUrl, toText, errMessage }

export default _exports
export { _exports as 'module.exports' }
