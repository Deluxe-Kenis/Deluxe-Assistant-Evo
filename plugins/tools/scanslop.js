// cr: Haimiya MD — .scanslop <url> : cek indikasi konten AI (slop) sebuah website lewat SniffSlop, hasil tampil sebagai kartu rich HTML.
// Scraper asli: Melvin - t.me/luyatiem (sniffslop.com/api/scan)
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import _m242 from '../../lib/htmlcard.js'
const { sendHtmlCard, escapeHtml: esc, BASE_CSS } = _m242

const API = 'https://www.sniffslop.com/api/scan'
const UA = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36'

function normalizeUrl(value) {
  let url = String(value || '').trim()
  if (!url) throw new Error('URL tidak boleh kosong.')
  if (!/^https?:\/\//i.test(url)) url = `https://${url}`
  try {
    const u = new URL(url)
    if (!['http:', 'https:'].includes(u.protocol) || !u.hostname.includes('.')) throw 0
  } catch { throw new Error('URL website tidak valid.') }
  return url
}

async function scan(rawUrl) {
  const url = normalizeUrl(rawUrl)
  const res = await fetch(API, {
    method: 'POST',
    headers: {
      accept: '*/*', 'accept-language': 'id-ID,id;q=0.9,en-US;q=0.8,en;q=0.7', 'content-type': 'application/json',
      origin: 'https://www.sniffslop.com', referer: 'https://www.sniffslop.com/', 'user-agent': UA
    },
    body: JSON.stringify({ url }),
    signal: AbortSignal.timeout(120000)
  })
  const text = await res.text()
  let data
  try { data = JSON.parse(text) } catch { data = text }
  if (!res.ok) {
    const msg = typeof data === 'string' ? data.slice(0, 300) : data?.error || JSON.stringify(data)
    if (res.status === 422 && /not reachable/i.test(String(msg))) throw new Error('Website tidak dapat dijangkau oleh server SniffSlop.')
    throw new Error(`Scan gagal (HTTP ${res.status}): ${msg}`)
  }
  if (!data || typeof data !== 'object' || typeof data.score === 'undefined') throw new Error('Respons API tidak sesuai format yang diharapkan.')
  return { url, data }
}

// ---------- tampilan ----------
const label = (k) => String(k).replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]+/g, ' ').replace(/^./, (c) => c.toUpperCase())
const clip = (s, n = 280) => { s = String(s ?? '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s }
function plain(v) {
  if (v === null || v === undefined) return ''
  if (typeof v === 'object') {
    return Object.entries(v).filter(([, x]) => x !== null && typeof x !== 'object').slice(0, 6).map(([k, x]) => `${label(k)}: ${x}`).join(' · ')
  }
  return String(v)
}

function verdict(pct) {
  if (pct < 30) return { t: 'Kemungkinan besar buatan manusia', c: '#22c55e', e: '🟢' }
  if (pct < 60) return { t: 'Campuran / belum pasti', c: '#f59e0b', e: '🟡' }
  return { t: 'Indikasi kuat konten AI', c: '#ef4444', e: '🔴' }
}

function section(key, val) {
  const title = `<div class="h">${esc(label(key))}</div>`
  if (Array.isArray(val)) {
    const items = val.map(plain).filter(Boolean).slice(0, 8)
    if (!items.length) return ''
    return `<div class="box">${title}${items.map((x) => `<div class="li">• ${esc(clip(x))}</div>`).join('')}</div>`
  }
  if (val && typeof val === 'object') {
    const rows = Object.entries(val).filter(([, x]) => x !== null && x !== '' && typeof x !== 'object').slice(0, 10)
    if (!rows.length) return ''
    return `<div class="box">${title}${rows.map(([k, x]) => `<div class="kv"><span>${esc(label(k))}</span><b>${esc(clip(x, 80))}</b></div>`).join('')}</div>`
  }
  if (val === null || val === undefined || val === '') return ''
  if (typeof val === 'string' && val.length > 60) return `<div class="box">${title}<div class="p">${esc(clip(val, 600))}</div></div>`
  return `<div class="kv"><span>${esc(label(key))}</span><b>${esc(clip(val, 80))}</b></div>`
}

function buildCard(url, data) {
  let pct = Number(data.score)
  if (!Number.isFinite(pct)) pct = 0
  if (pct <= 1 && !Number.isInteger(pct)) pct *= 100
  pct = Math.max(0, Math.min(100, pct))
  const v = verdict(pct)
  const host = (() => { try { return new URL(url).hostname } catch { return url } })()
  const skip = new Set(['score', 'url'])
  const parts = Object.entries(data).filter(([k]) => !skip.has(k)).map(([k, x]) => section(k, x)).filter(Boolean)
  const rows = parts.filter((p) => p.startsWith('<div class="kv">')).join('')
  const boxes = parts.filter((p) => !p.startsWith('<div class="kv">')).slice(0, 8).join('')
  return `<style>${BASE_CSS}
.score{text-align:center;padding:6px 0 12px}
.num{font-size:54px;font-weight:900;line-height:1;color:${v.c}}
.num small{font-size:20px;color:var(--soft)}
.verd{font-size:13px;font-weight:800;margin-top:6px}
.bar{height:10px;border-radius:6px;background:var(--card2);margin:12px 4px 0;overflow:hidden}
.bar i{display:block;height:100%;width:${pct.toFixed(0)}%;background:${v.c};border-radius:6px}
.box{margin-top:8px}.h{font-size:11px;font-weight:800;color:var(--acc2);letter-spacing:.4px;text-transform:uppercase;margin-bottom:6px}
.li,.p{font-size:12px;line-height:1.45;color:#dfe4ff;margin-top:3px}
.kv{display:flex;justify-content:space-between;gap:10px;font-size:12px;padding:5px 2px;border-bottom:1px solid var(--line)}
.kv span{color:var(--soft)}.kv b{text-align:right;word-break:break-word}
.rows{margin-top:8px}.foot{margin-top:12px;text-align:center;font-size:10px;color:var(--soft)}
</style>
<div class="stage"><div class="app">
<div class="top"><div class="logo">🔍</div><div class="meta"><div class="title">Scan Slop</div><div class="sub">${esc(host)}</div></div></div>
<div class="box score"><div class="num">${pct.toFixed(pct % 1 ? 1 : 0)}<small>/100</small></div><div class="verd">${v.e} ${esc(v.t)}</div><div class="bar"><i></i></div></div>
${rows ? `<div class="box rows">${rows}</div>` : ''}${boxes}
<div class="foot">SniffSlop · skor makin tinggi = makin terindikasi konten AI</div>
</div></div>`
}

function buildText(url, data) {
  const lines = [`🔍 *SCAN SLOP*\n🌐 ${url}\n📊 Skor: *${data.score}*`]
  for (const [k, v] of Object.entries(data)) {
    if (k === 'score' || k === 'url' || v === null || v === '') continue
    const t = Array.isArray(v) ? v.map(plain).filter(Boolean).slice(0, 6).map((x) => `• ${clip(x, 160)}`).join('\n') : clip(plain(v) || v, 300)
    if (t) lines.push(`*${label(k)}*\n${t}`)
  }
  return lines.join('\n\n')
}

export default {
  platform: 'whatsapp',
  name: 'scanslop',
  alias: ['slopscan', 'sniffslop', 'cekslop', 'cekaiweb'],
  category: 'tools',
  limit: true,
  desc: 'Cek indikasi konten AI sebuah website (.scanslop <url>) — kartu rich HTML',
  scan, buildCard,

  async run({ sock, m, args, reply, prefix, command, isOwner, isPremium }) {
    const cancel = (t) => { require('../../lib/limit').refund([m.sender, ...m.altIds], isOwner || isPremium); return reply(t) }
    const input = args[0] || m.quoted?.text?.match(/https?:\/\/\S+/)?.[0]
    if (!input) return cancel(`Contoh: ${prefix}${command} https://example.com`)
    await sock.sendMessage(m.chat, { react: { text: '⏳', key: m.key } }).catch(() => {})
    let r
    try { r = await scan(input) } catch (e) { return cancel(`❌ ${e.message}`) }
    const ok = await sendHtmlCard(sock, m, buildCard(r.url, r.data), 'Scan Slop', '🔍', { quoted: m }).catch(() => false)
    if (!ok) await reply(buildText(r.url, r.data)) // kartu gagal (WA lama) -> teks biasa
  }
}
