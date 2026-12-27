// cr: haimiya md saca
// lib/lumaai.js — gambar -> video lewat Luma AI (API Termai, stream SSE). Diadaptasi dari library/function.js haimiyaai.
// Key/URL: global.api.xterm.{url,key} atau global.termai / global.apitermai di settings.js; kalau kosong memakai bawaan haimiyaai.
'use strict'
const axios = require('axios')

const cfg = () => ({
  url: String((global.api && global.api.xterm && global.api.xterm.url) || global.termai || 'https://api.termai.cc').replace(/\/+$/, ''),
  key: (global.api && global.api.xterm && global.api.xterm.key) || global.apitermai || 'haimiya-termai404'
})

async function luma(imageBuffer) {
  if (!Buffer.isBuffer(imageBuffer)) throw new Error('Gambar tidak valid')
  const { url, key } = cfg()
  const res = await axios.post(`${url}/api/img2video/luma?key=${encodeURIComponent(key)}`, imageBuffer, {
    headers: { 'Content-Type': 'application/octet-stream', 'Accept': 'text/event-stream', 'Accept-Encoding': 'identity', 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
    decompress: false, responseType: 'stream', timeout: 360000, maxBodyLength: Infinity, validateStatus: () => true
  })
  if (res.status >= 400) {
    let detail = `Termai HTTP ${res.status}`
    try {
      const chunks = []
      for await (const c of res.data) chunks.push(c)
      const j = JSON.parse(Buffer.concat(chunks).toString('utf8'))
      detail = j.msg || j.message || j.error || detail
    } catch {}
    try { res.data.destroy() } catch {}
    throw new Error(detail)
  }

  return new Promise((resolve, reject) => {
    let finished = false, completed = false, buf = ''
    let stall
    const finish = (err, val) => {
      if (finished) return
      finished = true
      clearTimeout(total); clearTimeout(stall)
      try { res.data.destroy() } catch {}
      err ? reject(err) : resolve(val)
    }
    const total = setTimeout(() => finish(new Error('Timeout menunggu hasil Luma AI (melebihi 6 menit)')), 360000)
    const resetStall = () => {
      if (finished || completed) return
      clearTimeout(stall)
      stall = setTimeout(() => finish(new Error('Luma AI tidak ada progres selama 5 menit')), 300000)
    }
    resetStall()

    const onLine = (line) => {
      const t = line.trim()
      if (!t) return
      let data = null
      const ev = t.match(/^data:\s*(.+)$/)
      try { data = ev ? JSON.parse(ev[1]) : (t.startsWith('{') && t.endsWith('}') ? JSON.parse(t) : null) } catch {}
      if (!data) return
      resetStall()
      const vUrl = data.video?.url || (typeof data.video === 'string' ? data.video : null)
      if (data.status === 'failed' || data.status === 'error') return finish(Object.assign(new Error(data.msg || data.message || 'Luma gagal memproses'), data))
      if (data.status === 'completed' || (vUrl && !['pending', 'processing', 'generating', 'queueing'].includes(data.status))) {
        completed = true
        clearTimeout(stall)
        if (!vUrl) return finish(null, data)
        axios.get(vUrl, { responseType: 'arraybuffer', timeout: 90000, maxContentLength: Infinity })
          .then((r) => { const b = Buffer.from(r.data); data.video = { url: vUrl, buffer: b.length > 1000 ? b : null, thumbnail: data.video?.thumbnail }; finish(null, data) })
          .catch(() => finish(null, data))
      }
    }

    res.data.on('data', (chunk) => {
      if (finished || completed) return
      try {
        buf += chunk.toString()
        const lines = buf.split('\n'); buf = lines.pop()
        lines.forEach(onLine)
      } catch (e) { finish(e) }
    })
    res.data.on('error', (e) => { if (!completed) finish(e) })
    res.data.on('end', () => {
      if (buf.trim() && !completed && !finished) { try { onLine(buf) } catch {} }
      if (!completed && !finished) finish(new Error('Koneksi stream Luma terputus sebelum video selesai diproses'))
    })
  })
}

module.exports = { luma }
