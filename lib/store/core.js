// Inti fitur TOKO (store) — di-port dari Haimiya AI (plugins/rzx-store + lib/store).
// Alur: produk -> order -> invoice QRIS dinamis (kode unik) -> pembeli kirim bukti -> owner ACC/tolak -> produk dikirim ke chat pribadi pembeli.
// Data : database/store.json  { products, orders, seq }   File produk: database/store-files/
// Config (config.get / settings.js / .settoko / .setqris):
//   storeName (nama toko) · qrisStatic (teks QRIS statis, diawali 000201) · storeTtlMin (menit, default 15) · storeUniqueMax (default 99) · storeMinPrice (default 1000)
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import config from '../config.js'

const DB_DIR = path.join(__dirname, '..', '..', 'database')
const FILE = path.join(DB_DIR, 'store.json')
const FILES_DIR = path.join(DB_DIR, 'store-files')

// ───────── data ─────────
let cache = null
function db() {
  if (cache) return cache
  try { cache = JSON.parse(fs.readFileSync(FILE, 'utf8')) } catch { cache = {} }
  if (!cache || typeof cache !== 'object') cache = {}
  if (!cache.products) cache.products = {}
  if (!cache.orders) cache.orders = {}
  if (!cache.seq) cache.seq = 0
  return cache
}
function save() {
  if (!cache) return
  fs.mkdirSync(DB_DIR, { recursive: true })
  const tmp = FILE + '.tmp'
  fs.writeFileSync(tmp, JSON.stringify(cache, null, 2))
  fs.renameSync(tmp, FILE)
}

// ───────── config ─────────
const num = (v, d) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : d }
const storeName = () => String(config.get('storeName') || `Toko ${config.get('botName') || 'Bot'}`)
const ttlMin = () => num(config.get('storeTtlMin'), 15)
const uniqueMax = () => Math.min(999, Math.round(num(config.get('storeUniqueMax'), 99)))
const minPrice = () => Math.round(num(config.get('storeMinPrice'), 1000))
const LATE_PROOF_HOURS = 24
const HISTORY_LIMIT = 10
const PICKER_MAX = 10

// ───────── kategori ─────────
const CATS = {
  script: { emoji: '🍓', name: 'Script Bot', desc: 'Script bot WhatsApp siap pakai' },
  web: { emoji: '🍅', name: 'Source Code Website', desc: 'Source code website siap deploy' },
  jasa: { emoji: '🍋', name: 'Jasa Custom', desc: 'Pembuatan & perbaikan sesuai request' },
  lain: { emoji: '✨', name: 'Lainnya', desc: 'Produk lain' }
}
const catKey = (pr) => (CATS[pr && pr.cat] ? pr.cat : 'lain')
const catOf = (pr) => CATS[catKey(pr)]
const productsOf = (key) => Object.values(db().products).filter((pr) => catKey(pr) === key)
function deliveryLabel(pr) {
  if (Array.isArray(pr && pr.stock)) return '⚡ Otomatis (dari stok)'
  if (pr && (pr.file || pr.deliver)) return '⚡ Otomatis (langsung dikirim)'
  return '👤 Diproses owner'
}

// ───────── format ─────────
const rp = (n) => `Rp ${Number(n).toLocaleString('id-ID')}`
const tagOf = (jid) => String(jid || '').split('@')[0].split(':')[0]
const normJid = (j) => String(j || '').replace(/:\d+@/, '@')
const dayKey = (ts) => new Date(ts).toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' })
const ago = (ts) => {
  const s = Math.max(0, Math.floor((Date.now() - ts) / 1000))
  if (s < 60) return 'baru saja'
  if (s < 3600) return `${Math.floor(s / 60)} mnt lalu`
  if (s < 86400) return `${Math.floor(s / 3600)} jam lalu`
  return `${Math.floor(s / 86400)} hari lalu`
}
const STATUS = {
  pending: '⏳ Menunggu bayar', waiting: '🕵️ Menunggu konfirmasi', done: '✅ Selesai',
  rejected: '❌ Ditolak', cancelled: '🚫 Dibatalkan', expired: '⌛ Kedaluwarsa'
}
const ACTIVE = new Set(['pending', 'waiting'])
const normId = (raw) => { const d = String(raw || '').replace(/\D/g, ''); return d ? `INV-${d.padStart(4, '0')}` : null }

// ───────── pembeli (LID / nomor) ─────────
const idsOf = (m) => [...new Set([m.sender, ...(m.altIds || [])].filter(Boolean).map(normJid))]
const buyerOf = (m) => {
  const ids = idsOf(m)
  return ids.find((j) => /@s\.whatsapp\.net$/.test(j)) || ids[0] || normJid(m.sender)
}
const isMine = (o, m) => { const mine = idsOf(m); return (o.ids || [o.buyer]).some((j) => mine.includes(j)) }
const ownerJids = () => [].concat(config.get('owner') || []).map((n) => String(n).replace(/\D/g, '')).filter(Boolean).map((n) => `${n}@s.whatsapp.net`)

// ───────── stok & order ─────────
const activeOrdersOf = (code) => Object.values(db().orders).filter((o) => o.code === code && ACTIVE.has(o.status))
const available = (pr) => (Array.isArray(pr.stock) ? Math.max(0, pr.stock.length - activeOrdersOf(pr.code).length) : Infinity)
const stockLabel = (pr, owner = false) => {
  if (!Array.isArray(pr.stock)) return owner ? 'manual' : 'ready'
  const n = available(pr)
  return n > 0 ? String(owner ? pr.stock.length : n) : 'habis'
}
function expireOrders() {
  const d = db()
  let changed = false
  for (const o of Object.values(d.orders)) {
    if (o.status === 'pending' && Date.now() - o.createdAt > ttlMin() * 60000) { o.status = 'expired'; changed = true }
  }
  if (changed) save()
}

// ───────── QRIS ─────────
function crc16(str) {
  let crc = 0xffff
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8
    for (let b = 0; b < 8; b++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}
const cleanQris = (s) => String(s || '').replace(/[\r\n]+/g, '').trim() // spasi dipertahankan: nama merchant/kota QRIS bisa berspasi & ikut dihitung CRC
const qrisText = () => cleanQris(config.get('qrisStatic'))
const crcValid = (q) => q.length >= 8 && q.slice(0, -4).endsWith('6304') && crc16(q.slice(0, -4)) === q.slice(-4).toUpperCase()
const qrisReady = () => { const q = qrisText(); return q.startsWith('000201') && crcValid(q) }
function parseTLV(qris) {
  const out = []
  let i = 0
  while (i < qris.length) {
    if (i + 4 > qris.length) throw new Error('Format QRIS rusak.')
    const tag = qris.slice(i, i + 2)
    const len = parseInt(qris.slice(i + 2, i + 4), 10)
    if (Number.isNaN(len) || len < 0 || i + 4 + len > qris.length) throw new Error(`Format QRIS rusak pada tag ${tag}.`)
    out.push({ tag, value: qris.slice(i + 4, i + 4 + len) })
    i += 4 + len
  }
  return out
}
const tlv = (tag, value) => `${tag}${String(value.length).padStart(2, '0')}${value}`
function toDynamic(staticQris, nominal) {
  const items = []
  for (const el of parseTLV(staticQris)) {
    if (['54', '55', '56', '57', '63'].includes(el.tag)) continue
    items.push(el.tag === '01' ? { tag: '01', value: '12' } : el)
  }
  if (!items.some((x) => x.tag === '01')) items.splice(1, 0, { tag: '01', value: '12' })
  let at = items.findIndex((x) => x.tag === '58')
  if (at < 0) at = items.length
  items.splice(at, 0, { tag: '54', value: String(nominal) })
  const body = items.map((x) => tlv(x.tag, x.value)).join('') + '6304'
  return body + crc16(body)
}

// ───────── tombol (native flow; klik kembali sebagai teks perintah) ─────────
const quick = (label, id) => ({ name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: label, id }) })
const pick = (title, sections) => ({ name: 'single_select', buttonParamsJson: JSON.stringify({ title, sections }) })
const row = (title, id, description = '') => ({ title, id, description })
const urlBtn = (label, u) => ({ name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: label, url: u, merchant_url: u }) })
const copyBtn = (label, code) => ({ name: 'cta_copy', buttonParamsJson: JSON.stringify({ display_text: label, copy_code: String(code) }) })
const homeBtn = (p) => quick('🏠 Menu Toko', `${p}store`)

function hintText(buttons) {
  const lines = []
  for (const b of buttons) {
    let j = {}
    try { j = JSON.parse(b.buttonParamsJson) } catch {}
    if (b.name === 'quick_reply') lines.push(`• ${j.display_text} → ${j.id}`)
    else if (b.name === 'single_select') for (const s of j.sections || []) for (const r of s.rows || []) lines.push(`• ${r.title} → ${r.id}`)
    else if (b.name === 'cta_url') lines.push(`• ${j.display_text}: ${j.url}`)
    else if (b.name === 'cta_copy') lines.push(`• ${j.display_text}: ${j.copy_code}`)
  }
  return lines.join('\n')
}

// Kirim pesan (teks / gambar) + tombol ke `jid`. Gagal bikin tombol -> otomatis teks biasa berisi perintahnya.
async function sendTo(sock, jid, o, quoted) {
  const buttons = (o.buttons || []).filter(Boolean)
  const mentions = o.mentions || []
  const opts = quoted ? { quoted } : {}
  const plain = () => {
    const hint = buttons.length ? `\n\n${hintText(buttons)}` : ''
    const content = o.image
      ? { image: o.image, caption: `${o.text || ''}${hint}`, mentions }
      : { text: `${o.text || ''}${hint}`, mentions }
    return sock.sendMessage(jid, content, opts)
  }
  if ((sock.platform || 'whatsapp') !== 'whatsapp' || !buttons.length) return plain()
  try {
    const bm = {
      contentText: o.text || ' ',
      footerText: `© ${config.get('botName') || ''}`.trim(),
      buttons,
      contextInfo: { mentionedJid: mentions }
    }
    if (o.image) {
      const baileys = require('@whiskeysockets/baileys')
      const med = await baileys.prepareWAMessageMedia({ image: o.image }, { upload: sock.waUploadToServer })
      bm.imageMessage = med.imageMessage
      bm.headerType = 4
    } else bm.headerType = 1
    return await require('../flowbtn').relay(sock, jid, { buttonsMessage: bm }, { quoted })
  } catch (e) {
    console.error('[store:btn]', e.message)
    return plain()
  }
}
const send = (ctx, o) => sendTo(ctx.sock, o.to || ctx.m.chat, o, o.to ? undefined : ctx.m.msg)

async function notifyOwners(sock, o) {
  const res = []
  for (const j of ownerJids()) res.push(await sendTo(sock, j, o).then(() => true, () => false))
  return res.some(Boolean)
}

// ───────── pengiriman produk (saat ACC) ─────────
function fileOf(pr) {
  if (!pr || !pr.file) return null
  const p = path.join(FILES_DIR, path.basename(String(pr.file)))
  try { return fs.statSync(p).isFile() ? p : null } catch { return null }
}
async function deliver(sock, order, p = '.') {
  const d = db()
  const pr = d.products[order.code]
  let item = null
  if (pr && Array.isArray(pr.stock)) {
    if (!pr.stock.length) return { ok: false, reason: 'stok habis — isi dulu dengan addstok, lalu ACC lagi' }
    item = pr.stock.shift()
  } else if (pr && pr.deliver) item = pr.deliver
  const filePath = fileOf(pr)
  if (pr && pr.file && !filePath) return { ok: false, reason: `file produk tidak ditemukan di database/store-files (${pr.file})` }
  order.status = 'done'
  order.doneAt = Date.now()
  if (item) order.item = item
  save()
  const body = item || filePath
    ? `\n\n📦 *Pesanan kamu:*\n${item ? `${item}\n` : ''}${filePath ? '\n📎 File dikirim di pesan berikutnya 👇' : ''}`
    : '\n\nOwner akan memproses pesananmu dan menghubungi kamu di chat ini.'
  await sendTo(sock, order.buyer, {
    text: `✅ *PEMBAYARAN DITERIMA*\n\n🧾 ${order.id}\n🛍️ ${order.name}\n💳 ${rp(order.total)}${body}`,
    buttons: [quick('🛍️ Belanja Lagi', `${p}store`), quick('📜 Riwayat', `${p}riwayat`)]
  }).catch((e) => console.error('[store:deliver]', e.message))
  if (filePath) {
    await sock.sendMessage(order.buyer, {
      document: fs.readFileSync(filePath), mimetype: pr.fileMime || 'application/octet-stream',
      fileName: pr.fileName || path.basename(filePath), caption: `📦 ${pr.name}`
    }).catch((e) => console.error('[store:file]', e.message))
  }
  return { ok: true, item, file: !!filePath }
}

// ───────── tampilan ─────────
function menuView(p, isOwner) {
  const all = Object.values(db().products)
  const catRows = Object.entries(CATS)
    .map(([key, cat]) => ({ key, cat, n: productsOf(key).length }))
    .filter((x) => x.n > 0)
    .map((x) => row(`${x.cat.emoji} ${x.cat.name}`.slice(0, 24), `${p}kategori ${x.key}`, `${x.n} produk • ${x.cat.desc}`.slice(0, 72)))
  const more = [
    { title: 'Order Saya', rows: [
      row('🧾 Cek Order', `${p}cekorder`, 'Cek status order terakhir'),
      row('📜 Riwayat', `${p}riwayat`, 'Riwayat pembelianmu'),
      row('🚫 Batalkan Order', `${p}batalorder`, 'Batalkan order yang belum dibayar')
    ] }
  ]
  if (isOwner) {
    more.push({ title: 'Owner', rows: [
      row('📦 Pesanan Aktif', `${p}pesanan`, 'ACC / tolak pesanan'),
      row('📊 Rekap & Omset', `${p}rekap`, 'Penjualan hari ini, bulan ini, total'),
      row('📈 Status Toko', `${p}tokostat`, 'Ringkasan produk, stok, QRIS'),
      row('📖 Panduan Owner', `${p}tokopanduan`, 'Cara kelola produk & pengiriman')
    ] })
  }
  const lines = Object.entries(CATS)
    .map(([key, cat]) => ({ cat, n: productsOf(key).length })).filter((x) => x.n > 0)
    .map((x) => `┃ ${x.cat.emoji} ${x.cat.name} (${x.n})`)
  const wa = String(config.get('ownerContact') || (config.get('owner') || [])[0] || '').replace(/\D/g, '')
  const buttons = [
    pick('Pilih Kategori', [{ title: 'Kategori Produk', rows: [...catRows, row('🔎 Cari Produk', `${p}caritoko`, 'Cari produk dengan kata kunci')] }]),
    pick('Menu Lainnya', more),
    wa ? urlBtn('💬 Chat Owner', `https://wa.me/${wa}`) : quick('Semua Produk', `${p}produk`)
  ]
  return {
    text:
      `╭─▣「 *${storeName().toUpperCase()}* 」▣─╮\n` +
      (lines.length ? `${lines.join('\n')}\n` : '┃ Katalog masih kosong\n') +
      `╰─────────────➤\n\nBayar lewat QRIS\n📦 Produk dikirim setelah pembayaran dikonfirmasi\n\n_${all.length} produk tersedia. Pilih kategori lewat tombol di bawah._`,
    buttons
  }
}
function productListView(p, list, title) {
  const ready = list.filter((pr) => available(pr) > 0)
  const text = list.length
    ? `${title}\n\n${list.map((pr) => `🛍️ *${pr.name}*\n   🔖 ${pr.code}  |  💰 ${rp(pr.price)}  |  📦 ${stockLabel(pr)}`).join('\n\n')}\n\nTap *Pilih Produk* untuk membeli.${ready.length > PICKER_MAX ? `\nProduk lainnya: ${p}order <kode>` : ''}`
    : 'Katalog masih kosong.'
  const buttons = []
  if (ready.length) buttons.push(pick('Pilih Produk', [{ title: 'Produk tersedia', rows: ready.slice(0, PICKER_MAX).map((pr) => row(pr.name.slice(0, 24), `${p}order ${pr.code}`, `${rp(pr.price)} • stok ${stockLabel(pr)}`)) }]))
  buttons.push(homeBtn(p))
  return { text, buttons }
}
const GUIDE = (p) =>
  `📖 *CARA JUALAN*\n\n` +
  `1. ${p}setqris <teks QRIS statis>\n` +
  `2. ${p}addproduk nama|harga|isi yang dikirim ke pembeli\n   contoh: ${p}addproduk Script Bot|100000|https://link-download\n` +
  `3. Pembeli: ${p}store → pilih produk → bayar → ${p}bukti\n` +
  `4. Bukti masuk ke chat owner, tekan ACC → produk terkirim otomatis\n\n` +
  `Opsional: ${p}addstok kode item (item beda tiap pembeli) · ${p}setfile kode (balas dokumen) · ${p}delproduk kode\n` +
  `Pantau: ${p}pesanan · ${p}rekap`

const _exports = {
  db, save, storeName, ttlMin, uniqueMax, minPrice, LATE_PROOF_HOURS, HISTORY_LIMIT, PICKER_MAX,
  CATS, catKey, catOf, productsOf, deliveryLabel,
  rp, tagOf, normJid, dayKey, ago, STATUS, ACTIVE, normId,
  idsOf, buyerOf, isMine, ownerJids,
  activeOrdersOf, available, stockLabel, expireOrders,
  crc16, qrisText, cleanQris, crcValid, qrisReady, parseTLV, toDynamic,
  quick, pick, row, urlBtn, copyBtn, homeBtn, sendTo, send, notifyOwners,
  FILES_DIR, fileOf, deliver, menuView, productListView, GUIDE
}

export default _exports
export { _exports as 'module.exports' }
