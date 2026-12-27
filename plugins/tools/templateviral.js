// cr: Haimiya MD — .templateviral : cari template video viral, lihat detail slot foto, dan export video.
// Scraper asli: XvnSynC - t.me/luyatiem (templateviral.web.id)
/*
 * .templateviral                         -> bantuan
 * .templateviral home [jumlah]           -> template terbaru/populer
 * .templateviral search <kata kunci>     -> cari template
 * .templateviral detail <id|url>         -> detail + jumlah foto + cover
 * .templateviral export <id> [1080|720|480] [url1 url2 ...]
 *      foto dari: reply/kirim gambar dengan caption perintah, dan/atau URL gambar.
 *      Jika foto kurang dari jumlah slot, foto diulang bergantian.
 */
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import crypto from 'crypto'
import _m253 from '../../lib/basic/media.js'
const { mediaOf } = _m253

const HOST = 'https://templateviral.web.id'
const UA = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36'
let busy = false

async function api(url, opts = {}) {
  const res = await fetch(url, { ...opts, headers: { 'user-agent': UA, ...(opts.headers || {}) }, signal: opts.signal || AbortSignal.timeout(60000) })
  const text = await res.text()
  let data
  try { data = JSON.parse(text) } catch { data = text }
  if (!res.ok) throw new Error((data && data.error) || `HTTP ${res.status}`)
  return data
}

function parseId(input) {
  const s = String(input || '').trim()
  const mm = s.match(/\/t\/([^/?#]+)/i)
  return mm ? decodeURIComponent(mm[1]) : s
}

const mapEntry = (e) => ({
  id: String(e.id), title: e.title || '(tanpa judul)', app: e.app || null, tier: e.tier || null, ai: !!e.ai,
  ratio: e.ratio || null, slots: e.slots ?? 0, duration: e.duration_s ?? null, author: e.tiktokUsername || e.author || null
})

async function list({ q, limit = 10, offset = 0 } = {}) {
  const qs = new URLSearchParams({ limit: String(limit), offset: String(offset) })
  if (q) qs.set('q', q)
  const p = await api(`${HOST}/api/templates?${qs}`)
  return { items: (p.items || []).map(mapEntry), total: p.counts?.all ?? null }
}

function fmtList(items, title) {
  if (!items.length) return '❌ Tidak ada template ditemukan.'
  const rows = items.map((t, i) =>
    `*${i + 1}. ${t.title}*\n   🆔 \`${t.id}\` · 🖼️ ${t.slots} foto${t.duration ? ` · ⏱️ ${Math.round(t.duration)}s` : ''}${t.ratio ? ` · ${t.ratio}` : ''}${t.app ? ` · ${t.app}` : ''}${t.ai ? ' · 🤖AI' : ''}`)
  return `🎬 *${title}*\n\n${rows.join('\n\n')}\n\nDetail: .templateviral detail <id>\nExport: .templateviral export <id> (reply foto)`
}

async function detail(rawId) {
  const id = parseId(rawId)
  if (!id) throw new Error('Template ID atau URL wajib diisi.')
  const enc = encodeURIComponent(id)
  let info = null, job = null
  try { info = await api(`${HOST}/api/t/${enc}`) } catch {}
  try { job = await api(`${HOST}/api/t/${enc}/job`) } catch {}
  let slots = Array.isArray(job?.slots) ? job.slots.length : 0
  if (!slots) {
    const d = info?.data && typeof info.data === 'object' ? info.data : info
    slots = Number(d?.slots?.length ?? d?.slots ?? d?.template?.slots) || 0
  }
  if (!slots && !info && !job) throw new Error(`Template "${id}" tidak ditemukan.`)
  const d = info?.data && typeof info.data === 'object' ? info.data : info || {}
  const t = d.template && typeof d.template === 'object' ? d.template : d
  return {
    id, title: t.title || t.name || `Template ${id}`, slots, scene: job?.scene || job?.meta || {},
    cover: `${HOST}/api/t/${enc}/cover.webp`, preview: `${HOST}/api/t/${enc}/preview.mp4`, page: `${HOST}/t/${enc}`
  }
}

function outputFor(job, res) {
  const scene = job.scene || job.meta || {}
  const srcW = Number(scene.width) || 720, srcH = Number(scene.height) || 1280, fps = Number(scene.fps) || 60
  const short = Math.min(srcW, srcH)
  const scale = res && (res < short || job.engine === 'am') ? res / short : 1
  const width = Math.max(2, Math.round(srcW * scale) & ~1), height = Math.max(2, Math.round(srcH * scale) & ~1)
  return { width, height, fps, bitrate: Math.max(1500000, Math.min(20000000, Math.round(width * height * fps * 0.14))), audioBitrate: 192000 }
}

async function exportVideo(id, images, res, onProgress) {
  const enc = encodeURIComponent(id)
  const job = await api(`${HOST}/api/t/${enc}/job`)
  const slotDefs = job.slots || []
  if (!slotDefs.length) throw new Error(`Template ${id} tidak punya slot media.`)

  const prepared = images.map((im) => ({ ...im, digest: crypto.createHash('sha256').update(im.buffer).digest('hex') }))
  const uniq = [...new Set(prepared.map((p) => p.digest))]
  const check = await api(`${HOST}/api/render/blobs/check`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ hashes: uniq }) })
  for (const digest of check.missing || []) {
    const media = prepared.find((p) => p.digest === digest)
    const put = await fetch(`${HOST}/api/render/blobs/${digest}`, { method: 'PUT', headers: { 'content-type': 'application/octet-stream', 'user-agent': UA }, body: media.buffer, signal: AbortSignal.timeout(90000) })
    if (!put.ok) throw new Error(`Upload foto gagal (HTTP ${put.status}).`)
  }

  const slots = {}
  slotDefs.forEach((s, i) => {
    const p = prepared[i % prepared.length]
    slots[s.key] = { sha: p.digest, kind: 'image', info: { kind: 'image' }, crop: null, trimStartSec: 0, type: p.mime, name: p.name }
  })
  const output = outputFor(job, res)
  const created = await api(`${HOST}/api/render/jobs`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ templateId: id, mode: 'export', output, slots, texts: {} }) })

  const started = Date.now()
  let done = false
  while (Date.now() - started < 180000) {
    const st = await api(`${HOST}/api/render/jobs/${created.id}`)
    if (st.state === 'done') { done = true; break }
    if (st.state === 'failed') throw new Error(st.error || 'Render cloud gagal.')
    if (onProgress) onProgress(Math.round((Date.now() - started) / 1000))
    await new Promise((r) => setTimeout(r, 2500))
  }
  if (!done) throw new Error('Render melewati batas waktu (3 menit).')
  const dl = await fetch(`${HOST}/api/render/jobs/${created.id}/result`, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(120000) })
  if (!dl.ok) throw new Error(`Gagal mengunduh hasil (HTTP ${dl.status}).`)
  return { buffer: Buffer.from(await dl.arrayBuffer()), output, slots: slotDefs.length, job: created.id }
}

async function fetchImage(url, i) {
  const res = await fetch(url, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(30000) })
  if (!res.ok) throw new Error(`Gagal mengunduh gambar (HTTP ${res.status}): ${url}`)
  const mime = (res.headers.get('content-type') || 'image/jpeg').split(';')[0]
  if (!mime.startsWith('image/')) throw new Error(`Bukan gambar: ${url}`)
  return { buffer: Buffer.from(await res.arrayBuffer()), mime, name: `media_${i + 1}.${mime.split('/')[1] || 'jpg'}` }
}

const HELP = (p) => `🎬 *TEMPLATE VIRAL*\n\n${p}templateviral home [jumlah]\n${p}templateviral search <kata kunci>\n${p}templateviral detail <id|url>\n${p}templateviral export <id> [1080|720|480] [url foto ...]\n\nExport: reply / kirim foto dengan caption perintah, dan/atau tulis URL foto. Foto kurang dari slot? Otomatis diulang bergantian.`

export default {
  platform: 'whatsapp',
  name: 'templateviral',
  alias: ['tv', 'tmplviral'],
  category: 'maker',
  limit: true,
  desc: 'Template video viral: cari, detail slot foto, dan export (.templateviral help)',

  async run({ sock, m, args, reply, prefix, isOwner, isPremium }) {
    const cancel = (t) => { require('../../lib/limit').refund([m.sender, ...m.altIds], isOwner || isPremium); return reply(t) }
    const sub = String(args[0] || '').toLowerCase()
    const rest = args.slice(1)
    const react = (e) => sock.sendMessage(m.chat, { react: { text: e, key: m.key } }).catch(() => {})
    try {
      if (!sub || sub === 'help') return cancel(HELP(prefix))

      if (sub === 'home' || sub === 'list') {
        const n = Math.max(1, Math.min(20, parseInt(rest[0]) || 10))
        const { items, total } = await list({ limit: n })
        return reply(fmtList(items, `TEMPLATE VIRAL${total ? ` (${total} total)` : ''}`))
      }

      if (sub === 'search' || sub === 'cari') {
        const q = rest.join(' ').trim()
        if (!q) return cancel(`Contoh: ${prefix}templateviral search galaxy`)
        const { items } = await list({ q, limit: 10 })
        return reply(fmtList(items, `HASIL: ${q}`))
      }

      if (sub === 'detail' || sub === 'info') {
        if (!rest[0]) return cancel(`Contoh: ${prefix}templateviral detail <id>`)
        await react('⏳')
        const d = await detail(rest[0])
        const caption = `🎬 *${d.title}*\n🆔 ${d.id}\n🖼️ Butuh *${d.slots || '?'}* foto${d.scene?.width ? `\n📐 ${d.scene.width}x${d.scene.height} · ${d.scene.fps || '?'}fps` : ''}\n🔗 ${d.page}\n▶️ Preview: ${d.preview}\n\nExport: ${prefix}templateviral export ${d.id} (reply foto)`
        try { return await sock.sendMessage(m.chat, { image: { url: d.cover }, caption }, { quoted: m.msg }) } catch { return reply(caption) }
      }

      if (sub === 'export' || sub === 'render') {
        const id = parseId(rest[0])
        if (!id) return cancel(`Contoh: ${prefix}templateviral export <id> 720 (reply foto)`)
        if (busy) return cancel('⏳ Masih ada render lain yang berjalan, coba sebentar lagi.')
        let res = 720
        const urls = []
        for (const a of rest.slice(1).flatMap((x) => x.split(/[,\n]+/))) {
          const r = a.match(/^(1080|720|480)p?$/i)
          if (r) res = Number(r[1])
          else if (/^https?:\/\//i.test(a)) urls.push(a)
        }
        busy = true
        try {
          await react('⏳')
          const images = []
          const media = mediaOf(m)
          if (media && ['image', 'sticker'].includes(media.kind)) images.push({ buffer: await media.download(), mime: media.mime || 'image/jpeg', name: 'media_0.jpg' })
          for (let i = 0; i < urls.length && images.length < 40; i++) images.push(await fetchImage(urls[i], images.length))
          if (!images.length) return cancel(`Butuh foto: reply/kirim gambar dengan caption perintah, atau tulis URL foto.\nCek jumlah foto: ${prefix}templateviral detail ${id}`)
          await reply(`🎬 Render dimulai (${res}p, ${images.length} foto). Biasanya 30–90 detik...`)
          const out = await exportVideo(id, images, res)
          await sock.sendMessage(m.chat, { video: out.buffer, mimetype: 'video/mp4', caption: `✅ *Template ${id}*\n📐 ${out.output.width}x${out.output.height} · ${out.output.fps}fps\n🖼️ ${out.slots} slot · ${images.length} foto\n📦 ${(out.buffer.length / 1048576).toFixed(1)} MB` }, { quoted: m.msg })
          return react('✅')
        } finally { busy = false }
      }

      return cancel(HELP(prefix))
    } catch (e) {
      console.error('[templateviral]', e.message)
      return cancel(`❌ ${e.message}`)
    }
  }
}
