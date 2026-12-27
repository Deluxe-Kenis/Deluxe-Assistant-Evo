// Pembelian sewa bot dengan PEMBAYARAN MANUAL (tanpa gateway, metode bayar diatur sendiri oleh owner).
// Pengganti buysewagc milik Rzx. Mengaktifkan sewa lewat helper plugins/owner/sewa.js.
//
// Pembeli (di grup yang mau disewa):
//   .buysewa                      lihat paket & harga          .buysewa <1|3|6|12|permanen>   buat pesanan
//   .bayar <id>                   kirim bukti (kirim/reply gambar bukti transfer)               .batalsewa <id>   batalkan pesanan
// Owner:
//   .accsewa <id>                 terima pembayaran -> sewa aktif otomatis    .tolaksewa <id> [alasan]
//   .ordersewa                    daftar pesanan menunggu (pending / menunggu konfirmasi)
//   .setpayment                   lihat/atur metode bayar:
//       .setpayment add <nama> | <nomor/rekening> | <atas nama>     .setpayment del <no>
//       .setpayment qris   (kirim/reply gambar QRIS)  |  .setpayment qris off
//       .setpayment kodeunik on|off     .setpayment ttl <menit>     .setpayment catatan <teks>
// Data: database/sewa_order.json, database/sewa-qris.jpg; metode bayar disimpan di config (sewaPayment, dst).
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import config from '../../lib/config.js'

const DB = path.join(__dirname, '..', '..', 'database')
const FILE = path.join(DB, 'sewa_order.json')
const QRIS = path.join(DB, 'sewa-qris.jpg')
const PACKS = {
  1: { key: 'bulan1', days: 30, label: '1 Bulan' },
  3: { key: 'bulan3', days: 90, label: '3 Bulan' },
  6: { key: 'bulan6', days: 180, label: '6 Bulan' },
  12: { key: 'bulan12', days: 360, label: '12 Bulan' },
  permanen: { key: 'permanen', days: 0, permanent: true, label: 'Permanen' }
}
const PACK_ALIAS = { perm: 'permanen', permanent: 'permanen', lifetime: 'permanen', selamanya: 'permanen', '1b': 1, '3b': 3, '6b': 6, '12b': 12 }

// ───────── data ─────────
const read = () => { try { const a = JSON.parse(fs.readFileSync(FILE, 'utf8')); return Array.isArray(a) ? a : [] } catch { return [] } }
const write = (l) => { fs.mkdirSync(DB, { recursive: true }); const t = FILE + '.tmp'; fs.writeFileSync(t, JSON.stringify(l, null, 2)); fs.renameSync(t, FILE) }
const patch = (id, fn) => { const l = read(); const o = l.find((v) => v.id === id); if (o) { fn(o); write(l) } return o }
const sw = () => require('../../lib/loader').findPlugin('sewa')?.api
const methods = () => [].concat(config.get('sewaPayment') || []).filter((x) => x && x.name)
const uniqueOn = () => String(config.get('sewaKodeUnik')) !== 'false'
const ttlMin = () => Math.max(5, Number(config.get('sewaOrderTtl')) || 60)
const note = () => String(config.get('sewaPayNote') || '')
const num = (j) => String(j || '').split('@')[0].split(':')[0]

function newId(list) {
  for (let i = 0; i < 50; i++) {
    const id = 'SW' + String(Math.floor(1000 + Math.random() * 9000))
    if (!list.some((o) => o.id === id)) return id
  }
  return 'SW' + Date.now().toString().slice(-6)
}
// pesanan pending yang lewat batas waktu otomatis jadi expired
function sweep() {
  const l = read(); let ch = false
  for (const o of l) if (o.status === 'pending' && Date.now() > o.expiresAt) { o.status = 'expired'; ch = true }
  if (ch) write(l)
  return l
}
const getOrder = (id) => sweep().find((o) => o.id === String(id || '').toUpperCase())

function payInfo(rp) {
  const ms = methods()
  let t = ''
  if (ms.length) t += ms.map((x, i) => `${i + 1}. *${x.name}*${x.number ? `\n   ${x.number}` : ''}${x.holder ? `\n   a.n. ${x.holder}` : ''}`).join('\n')
  if (fs.existsSync(QRIS)) t += `${t ? '\n' : ''}📷 *QRIS* (scan gambar di atas)`
  if (!t) t = '_Metode pembayaran belum diatur owner. Hubungi owner untuk bayar._'
  return t
}
const ownerJids = () => { try { return require('../../lib/access').allOwners().map((n) => n + '@s.whatsapp.net') } catch { return [] } }
async function notifyOwners(sock, content) {
  for (const j of ownerJids()) { await sock.sendMessage(j, content).catch(() => {}) }
}
const orderLine = (o) => `*${o.id}* • ${o.groupName || o.jid}\n   ${o.packLabel} • ${sw().rupiah(o.total)} • ${o.status === 'paid_wait' ? '⏳ menunggu konfirmasi' : o.status === 'pending' ? '🕐 belum bayar' : o.status}`

export default [
  {
    platform: 'whatsapp', name: 'buysewa', alias: ['buysewagc', 'ordersewagc'], category: 'store', group: true,
    desc: 'Beli sewa bot (pembayaran manual): .buysewa <1|3|6|12|permanen>',
    async run({ sock, m, args, prefix: p, reply }) {
      const api = sw()
      if (!api) return reply('Fitur sewa belum aktif.')
      const pr = api.price()
      if (!m.isGroup) return reply(`Pakai perintah ini di grup yang mau disewa.\nContoh: ${p}buysewa 1`)
      let raw = String(args[0] || '').toLowerCase()
      if (!raw) {
        return reply(`*🛒 BELI SEWA ${String(api.botName()).toUpperCase()}*\n\n│▣ 1 Bulan: ${api.rupiah(pr.bulan1)}  → ${p}buysewa 1\n│▣ 3 Bulan: ${api.rupiah(pr.bulan3)}  → ${p}buysewa 3\n│▣ 6 Bulan: ${api.rupiah(pr.bulan6)}  → ${p}buysewa 6\n│▣ 12 Bulan: ${api.rupiah(pr.bulan12)}  → ${p}buysewa 12\n│▣ Permanen: ${api.rupiah(pr.permanen)}  → ${p}buysewa permanen\n\nSetelah memesan, bayar sesuai petunjuk lalu kirim bukti dengan *${p}bayar <id pesanan>*.`)
      }
      if (PACK_ALIAS[raw] !== undefined) raw = String(PACK_ALIAS[raw])
      const pack = PACKS[raw]
      if (!pack) return reply(`Paket tidak dikenal. Pilih 1, 3, 6, 12 atau permanen.\nContoh: ${p}buysewa 1`)
      const list = sweep()
      const dupe = list.find((o) => o.jid === m.chat && ['pending', 'paid_wait'].includes(o.status) && o.buyer === m.sender)
      if (dupe) return reply(`Kamu masih punya pesanan untuk grup ini:\n${orderLine(dupe)}\n\nSelesaikan dengan *${p}bayar ${dupe.id}* atau batalkan dengan *${p}batalsewa ${dupe.id}*.`)
      const base = Number(pr[pack.key]) || 0
      if (!base) return reply('Harga paket ini belum diatur owner.')
      const kode = uniqueOn() ? Math.floor(1 + Math.random() * 99) : 0
      const meta = await sock.groupMetadata(m.chat).catch(() => null)
      const id = newId(list)
      const o = {
        id, jid: m.chat, groupName: meta?.subject || '', buyer: m.sender, buyerName: m.pushName || '',
        pack: raw, packLabel: pack.label, days: pack.days, permanent: !!pack.permanent,
        harga: base, kode, total: base + kode, status: 'pending', createdAt: Date.now(), expiresAt: Date.now() + ttlMin() * 60000
      }
      write([...list, o])
      const teks = `*🧾 PESANAN SEWA ${id}*\n\n👥 Grup: ${o.groupName || m.chat}\n📦 Paket: ${pack.label}\n💰 Harga: ${api.rupiah(base)}${kode ? `\n🔢 Kode unik: ${kode}` : ''}\n*💳 TOTAL BAYAR: ${api.rupiah(o.total)}*\n⏳ Batas bayar: ${ttlMin()} menit\n\n*Metode pembayaran:*\n${payInfo()}${note() ? `\n\n📝 ${note()}` : ''}\n\nSetelah transfer, kirim bukti (gambar) dengan caption *${p}bayar ${id}* atau reply gambar bukti dengan *${p}bayar ${id}*.\nBatalkan: ${p}batalsewa ${id}`
      if (fs.existsSync(QRIS)) return sock.sendMessage(m.chat, { image: fs.readFileSync(QRIS), caption: teks }, { quoted: m.msg })
      return reply(teks)
    }
  },

  {
    platform: 'whatsapp', name: 'bayar', alias: ['konfirmsewa'], category: 'store',
    desc: 'Kirim bukti pembayaran sewa: .bayar <id> (kirim/reply gambar bukti)',
    async run({ sock, m, args, prefix: p, reply }) {
      const api = sw()
      const id = String(args[0] || '').toUpperCase()
      if (!id) return reply(`Contoh: ${p}bayar SW1234 (kirim atau reply gambar bukti transfer)`)
      const o = getOrder(id)
      if (!o) return reply('❌ Pesanan tidak ditemukan.')
      if (o.buyer !== m.sender && !require('../../lib/access').isOwner([m.sender, ...(m.altIds || [])])) return reply('❌ Pesanan ini bukan milikmu.')
      if (o.status === 'expired') return reply('⌛ Pesanan sudah kedaluwarsa. Buat pesanan baru dengan .buysewa.')
      if (o.status === 'paid') return reply('✅ Pesanan ini sudah lunas dan sewa aktif.')
      if (o.status === 'canceled' || o.status === 'rejected') return reply('❌ Pesanan ini sudah ditutup. Buat pesanan baru dengan .buysewa.')
      const img = m.isImage ? m : m.quoted?.type === 'imageMessage' ? m.quoted : null
      if (!img) return reply(`Kirim bukti transfer berupa *gambar* dengan caption ${p}bayar ${id}, atau reply gambar bukti dengan perintah ini.`)
      let buf
      try { buf = await img.download() } catch { return reply('❌ Gagal mengunduh gambar. Coba kirim ulang.') }
      patch(id, (x) => { x.status = 'paid_wait'; x.proofAt = Date.now() })
      await notifyOwners(sock, {
        image: buf,
        caption: `💰 *BUKTI BAYAR SEWA*\n\nID: *${o.id}*\nGrup: ${o.groupName || o.jid}\nPembeli: @${num(o.buyer)} (${o.buyerName || '-'})\nPaket: ${o.packLabel}\nTotal: *${api.rupiah(o.total)}*\n\nTerima: *${p}accsewa ${o.id}*\nTolak: *${p}tolaksewa ${o.id} <alasan>*`,
        mentions: [o.buyer]
      })
      return reply(`✅ Bukti diterima. Pesanan *${o.id}* menunggu konfirmasi owner. Sewa aktif otomatis setelah dikonfirmasi.`)
    }
  },

  {
    platform: 'whatsapp', name: 'batalsewa', category: 'store',
    desc: 'Batalkan pesanan sewa milikmu: .batalsewa <id>',
    async run({ m, args, prefix: p, reply, isOwner }) {
      const id = String(args[0] || '').toUpperCase()
      if (!id) return reply(`Contoh: ${p}batalsewa SW1234`)
      const o = getOrder(id)
      if (!o) return reply('❌ Pesanan tidak ditemukan.')
      if (o.buyer !== m.sender && !isOwner) return reply('❌ Pesanan ini bukan milikmu.')
      if (!['pending', 'paid_wait'].includes(o.status)) return reply(`Pesanan tidak bisa dibatalkan (status: ${o.status}).`)
      patch(id, (x) => { x.status = 'canceled'; x.closedAt = Date.now() })
      return reply(`🗑 Pesanan *${id}* dibatalkan.${o.status === 'paid_wait' ? '\nKalau kamu sudah transfer, hubungi owner untuk pengembalian.' : ''}`)
    }
  },

  {
    platform: 'whatsapp', name: 'accsewa', alias: ['terimasewa'], category: 'owner', owner: true,
    desc: 'Konfirmasi pembayaran & aktifkan sewa: .accsewa <id>',
    async run({ sock, m, args, prefix: p, reply }) {
      const api = sw()
      const id = String(args[0] || '').toUpperCase()
      if (!id) return reply(`Contoh: ${p}accsewa SW1234  (lihat daftar: ${p}ordersewa)`)
      const o = getOrder(id)
      if (!o) return reply('❌ Pesanan tidak ditemukan.')
      if (o.status === 'paid') return reply('✅ Pesanan ini sudah dikonfirmasi sebelumnya.')
      if (['canceled', 'rejected'].includes(o.status)) return reply(`Pesanan sudah ditutup (${o.status}).`)
      // pesanan expired tetap boleh di-ACC owner (pembeli bisa saja transfer telat)
      const meta = await sock.groupMetadata(o.jid).catch(() => null)
      const name = meta?.subject || o.groupName || o.jid
      const { rec } = api.activate(o.jid, name, { permanent: o.permanent, days: o.days }, m.sender)
      patch(id, (x) => { x.status = 'paid'; x.paidAt = Date.now(); x.approvedBy = m.sender })
      const txt = api.successText(name, rec, o.permanent ? 'Permanen ♾️' : `${o.days} Hari`)
      await sock.sendMessage(o.jid, { text: `${txt}\n\n🧾 Pesanan ${o.id} lunas (${api.rupiah(o.total)}). @${num(o.buyer)}`, mentions: [o.buyer] }).catch(() => {})
      return reply(`✅ Pesanan *${o.id}* dikonfirmasi. Sewa grup "${name}" aktif${o.permanent ? ' permanen' : ' sampai ' + api.fmtDate(rec.expired)}.`)
    }
  },

  {
    platform: 'whatsapp', name: 'tolaksewa', category: 'owner', owner: true,
    desc: 'Tolak pesanan sewa: .tolaksewa <id> [alasan]',
    async run({ sock, args, prefix: p, reply }) {
      const id = String(args[0] || '').toUpperCase()
      if (!id) return reply(`Contoh: ${p}tolaksewa SW1234 bukti tidak valid`)
      const o = getOrder(id)
      if (!o) return reply('❌ Pesanan tidak ditemukan.')
      if (o.status === 'paid') return reply('Pesanan sudah lunas, tidak bisa ditolak. Hapus sewanya dengan .delsewa kalau perlu.')
      const why = args.slice(1).join(' ').trim() || 'bukti pembayaran tidak valid'
      patch(id, (x) => { x.status = 'rejected'; x.reason = why; x.closedAt = Date.now() })
      await sock.sendMessage(o.jid, { text: `❌ Pesanan sewa *${o.id}* ditolak.\nAlasan: ${why}\n\nHubungi owner atau buat pesanan baru dengan ${p}buysewa.`, mentions: [] }).catch(() => {})
      return reply(`🗑 Pesanan *${o.id}* ditolak (${why}).`)
    }
  },

  {
    platform: 'whatsapp', name: 'ordersewa', alias: ['listorder'], category: 'owner', owner: true,
    desc: 'Daftar pesanan sewa yang menunggu',
    async run({ prefix: p, reply }) {
      const open = sweep().filter((o) => ['pending', 'paid_wait'].includes(o.status))
      if (!open.length) return reply('Tidak ada pesanan yang menunggu.')
      open.sort((a, b) => (a.status === 'paid_wait' ? -1 : 1) - (b.status === 'paid_wait' ? -1 : 1))
      return reply(`*🧾 PESANAN SEWA (${open.length})*\n\n${open.map(orderLine).join('\n\n')}\n\nTerima: ${p}accsewa <id>  •  Tolak: ${p}tolaksewa <id> <alasan>`)
    }
  },

  {
    platform: 'whatsapp', name: 'setpayment', alias: ['setbayar'], category: 'owner', owner: true,
    desc: 'Atur metode bayar sewa: add/del/qris/kodeunik/ttl/catatan',
    async run({ m, text, prefix: p, reply }) {
      const raw = String(text || '').trim()
      const sub = raw.split(/\s+/)[0]?.toLowerCase() || ''
      const rest = raw.slice(sub.length).trim()
      const ms = methods()
      if (!sub || sub === 'list') {
        return reply(`*💳 PEMBAYARAN SEWA*\n\n${ms.length ? ms.map((x, i) => `${i + 1}. ${x.name} — ${x.number || '-'}${x.holder ? ' (a.n. ' + x.holder + ')' : ''}`).join('\n') : '_Belum ada metode bayar._'}\n\nQRIS: ${fs.existsSync(QRIS) ? '✅ terpasang' : '❌ belum'}\nKode unik: ${uniqueOn() ? 'ON' : 'OFF'} • Batas bayar: ${ttlMin()} menit${note() ? '\nCatatan: ' + note() : ''}\n\n*Atur:*\n${p}setpayment add DANA | 0812xxxx | Nama Pemilik\n${p}setpayment del <no>\n${p}setpayment qris  (kirim/reply gambar QRIS)  •  ${p}setpayment qris off\n${p}setpayment kodeunik on|off\n${p}setpayment ttl <menit>\n${p}setpayment catatan <teks>  (kosong = hapus)`)
      }
      if (sub === 'add' || sub === 'tambah') {
        const [name, number, holder] = rest.split('|').map((s) => s.trim())
        if (!name || !number) return reply(`Format: ${p}setpayment add <nama> | <nomor/rekening> | <atas nama>\nContoh: ${p}setpayment add DANA | 081234567890 | Kureza`)
        config.set('sewaPayment', [...ms, { name, number, holder: holder || '' }])
        return reply(`✅ Metode bayar *${name}* ditambahkan (${ms.length + 1} total).`)
      }
      if (['del', 'hapus', 'remove'].includes(sub)) {
        const i = Number(rest) - 1
        if (!ms[i]) return reply(`Nomor tidak ada. Lihat daftar: ${p}setpayment`)
        const [gone] = ms.splice(i, 1)
        config.set('sewaPayment', ms)
        return reply(`🗑 Metode bayar *${gone.name}* dihapus.`)
      }
      if (sub === 'qris') {
        if (/^(off|hapus|del)$/i.test(rest)) { try { fs.unlinkSync(QRIS) } catch {} return reply('🗑 QRIS dihapus.') }
        const img = m.isImage ? m : m.quoted?.type === 'imageMessage' ? m.quoted : null
        if (!img) return reply(`Kirim gambar QRIS dengan caption ${p}setpayment qris, atau reply gambar QRIS dengan perintah ini.`)
        fs.mkdirSync(DB, { recursive: true })
        fs.writeFileSync(QRIS, await img.download())
        return reply('✅ Gambar QRIS disimpan. Akan ditampilkan di setiap pesanan sewa.')
      }
      if (sub === 'kodeunik') {
        const v = /^(on|1|true|aktif)$/i.test(rest) ? true : /^(off|0|false|mati)$/i.test(rest) ? false : null
        if (v === null) return reply(`Contoh: ${p}setpayment kodeunik on`)
        config.set('sewaKodeUnik', v)
        return reply(`✅ Kode unik ${v ? 'ON (total bayar ditambah 1–99 supaya mudah dicocokkan)' : 'OFF'}.`)
      }
      if (sub === 'ttl') {
        const n = Number(rest)
        if (!n || n < 5) return reply(`Contoh: ${p}setpayment ttl 60  (menit, minimal 5)`)
        config.set('sewaOrderTtl', n)
        return reply(`✅ Batas waktu bayar: ${n} menit.`)
      }
      if (sub === 'catatan' || sub === 'note') {
        config.set('sewaPayNote', rest)
        return reply(rest ? '✅ Catatan pembayaran disimpan.' : '🗑 Catatan pembayaran dihapus.')
      }
      return reply(`Perintah tidak dikenal. Ketik ${p}setpayment untuk bantuan.`)
    }
  }
]
