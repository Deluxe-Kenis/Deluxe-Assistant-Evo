/*
 * Tools reze (batch 2, ditulis ulang):
 *   .struk  (alias printstruk, buatstruk)  struk belanja gambar. Format van tetap jalan, ditambah banyak barang (satu per baris):
 *             .struk Toko Berkah | 08123456789 | Kopi Susu | 2 | 5000
 *             .struk Kopi Susu | 2 | 5000
 *             baris berikutnya:  Roti | 1 | 7000
 *   .typewriter [-speed ms] [-chunk kata] <teks>  (alias ngetik, streamtext)  teks muncul bertahap lewat edit pesan native
 */
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import path from 'path'
const FONT_DIR = path.join(__dirname, '..', '..', 'assets', 'fonts')
const rupiah = (n) => `Rp ${Number(n || 0).toLocaleString('id-ID')}`
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const wib = () => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('id-ID', { timeZone: global.timezone || 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date()).map((x) => [x.type, x.value]))
  return `${p.day}-${p.month}-${p.year} ${p.hour}:${p.minute}`
}

let fontsOk = false
function canvasLib() {
  const lib = require('@napi-rs/canvas')
  if (!fontsOk) { fontsOk = true; for (const [f, n] of [['Inter-Medium.ttf', 'StrukM'], ['Inter-Bold.ttf', 'StrukB']]) { try { lib.GlobalFonts.registerFromPath(path.join(FONT_DIR, f), n) } catch {} } }
  return lib
}

function parseStruk(text) {
  const store = { nama: 'KARIS JAYA SHOP', telp: '0812345678' }, items = []
  for (const line of String(text).split(/\n/).map((l) => l.trim()).filter(Boolean)) {
    const p = line.split('|').map((x) => x.trim())
    let prod
    if (p.length >= 5) { store.nama = p[0].slice(0, 28); store.telp = p[1].slice(0, 20); prod = p.slice(2, 5) }
    else if (p.length >= 3) prod = p.slice(0, 3)
    else throw new Error('Format kurang lengkap. Pakai: Nama Produk | Jumlah | Harga')
    const qty = Math.max(1, Math.floor(Number(prod[1]) || 1)), harga = Math.max(0, Number(String(prod[2]).replace(/[^\d.]/g, '')) || 0)
    items.push({ nama: prod[0].slice(0, 30), qty, harga, sub: qty * harga })
  }
  if (!items.length) throw new Error('Tidak ada barang.')
  if (items.length > 20) throw new Error('Maksimal 20 barang.')
  return { store, items }
}

function drawStruk({ store, items }) {
  const { createCanvas } = canvasLib()
  const W = 620, pad = 40, lh = 40, H = 330 + items.length * (lh * 2) + 220
  const cv = createCanvas(W, H), x = cv.getContext('2d')
  x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, H)
  const mid = (t, y, font, color = '#111') => { x.font = font; x.fillStyle = color; x.textAlign = 'center'; x.fillText(t, W / 2, y) }
  const left = (t, y, font = '24px StrukM, sans-serif') => { x.font = font; x.fillStyle = '#111'; x.textAlign = 'left'; x.fillText(t, pad, y) }
  const right = (t, y, font = '24px StrukM, sans-serif') => { x.font = font; x.fillStyle = '#111'; x.textAlign = 'right'; x.fillText(t, W - pad, y) }
  const dash = (y) => { x.strokeStyle = '#666'; x.lineWidth = 2; x.setLineDash([8, 8]); x.beginPath(); x.moveTo(pad, y); x.lineTo(W - pad, y); x.stroke(); x.setLineDash([]) }

  let y = 70
  mid(store.nama.toUpperCase(), y, '36px StrukB, sans-serif'); y += 40
  mid(`Telp: ${store.telp}`, y, '22px StrukM, sans-serif', '#444'); y += 36
  dash(y); y += 42
  left(wib(), y, '22px StrukM, sans-serif'); right(`#${Math.floor(Math.random() * 90000 + 10000)}`, y, '22px StrukM, sans-serif'); y += 28
  dash(y); y += 44
  let total = 0, qtyAll = 0
  for (const it of items) {
    left(it.nama, y, '25px StrukB, sans-serif'); y += lh - 4
    left(`${it.qty} x ${rupiah(it.harga)}`, y, '23px StrukM, sans-serif'); right(rupiah(it.sub), y); y += lh + 6
    total += it.sub; qtyAll += it.qty
  }
  dash(y - 14); y += 26
  left(`Total (${qtyAll} item)`, y, '27px StrukB, sans-serif'); right(rupiah(total), y, '27px StrukB, sans-serif'); y += 52
  dash(y - 14); y += 30
  mid('TERIMA KASIH', y, '28px StrukB, sans-serif'); y += 38
  mid('Barang yang sudah dibeli tidak dapat ditukar', y, '19px StrukM, sans-serif', '#666')
  return cv.toBuffer('image/png')
}

function parseTyper(args) {
  const tokens = args.flatMap((a) => String(a).trim().split(/\s+/)).filter(Boolean)
  const flags = {}, words = []
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]
    if (t.startsWith('-') && /^-+(speed|chunk)$/i.test(t) && /^\d+$/.test(tokens[i + 1] || '')) { flags[t.replace(/^-+/, '').toLowerCase()] = Number(tokens[++i]); continue }
    words.push(t)
  }
  return { flags, text: words.join(' ') }
}

export default {
  platform: 'whatsapp',
  name: 'struk',
  alias: ['printstruk', 'buatstruk', 'typewriter', 'ngetik', 'streamtext'],
  category: 'tools',
  desc: 'Struk belanja gambar (.struk) dan efek mengetik (.typewriter)',

  async run({ sock, m, command, args, text, reply, prefix }) {
    if (['typewriter', 'ngetik', 'streamtext'].includes(command)) {
      const { flags, text: t } = parseTyper(args)
      if (!t) return reply(`*TYPEWRITER*\nTeks muncul bertahap dengan mengedit satu pesan.\n\n${prefix}${command} <teks>\n${prefix}${command} -speed 700 -chunk 3 <teks>\n(speed min 350 ms, default 700 • chunk = kata per langkah, default 3)`)
      if (t.length > 1200) return reply('Teks terlalu panjang (maks 1200 karakter).')
      const speed = Math.max(350, flags.speed || 700), per = Math.max(1, flags.chunk || 3)
      const words = t.split(/\s+/), steps = []
      for (let i = per; i < words.length; i += per) steps.push(words.slice(0, i).join(' '))
      steps.push(words.join(' '))
      const shown = steps.length > 60 ? steps.filter((_, i) => i % Math.ceil(steps.length / 60) === 0 || i === steps.length - 1) : steps
      const sent = await sock.sendMessage(m.chat, { text: shown[0] + ' ▌' })
      for (let i = 1; i < shown.length; i++) {
        await sleep(speed)
        await sock.sendMessage(m.chat, { text: shown[i] + (i === shown.length - 1 ? '' : ' ▌'), edit: sent.key }).catch(() => {})
      }
      return
    }

    // struk
    const input = String(text || '').trim()
    if (!input) return reply(`*STRUK BELANJA*\n\nDengan nama toko:\n${prefix}${command} Toko Berkah | 08123456789 | Kopi Susu | 2 | 5000\n\nTanpa toko:\n${prefix}${command} Kopi Susu | 2 | 5000\n\nBanyak barang → satu barang per baris:\n${prefix}${command} Kopi | 2 | 5000\nRoti | 1 | 7000`)
    let data
    try { data = parseStruk(input) } catch (e) { return reply(`❌ ${e.message}`) }
    try {
      return await sock.sendMessage(m.chat, { image: drawStruk(data), caption: `🧾 Struk ${data.store.nama} — ${data.items.length} barang` }, { quoted: m.msg })
    } catch (e) { console.error('[struk]', e); return reply('❌ Gagal membuat struk: ' + e.message) }
  }
}
