// TOKO — owner: .addproduk .delproduk .addstok .setfile .setqris .tokobantuan
import fs from 'fs'
import path from 'path'
import config from '../../lib/config.js'
import S from '../../lib/store/core.js'
const P = (ctx) => ctx.prefix || '.'

function makeCode(name) {
  const d = S.db()
  const base = String(name).toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 8) || 'p'
  let code = base
  for (let i = 2; d.products[code]; i++) code = `${base}${i}`
  return code
}

export default [
  {
    name: 'addproduk', owner: true, desc: 'Tambah produk: addproduk nama|harga|isi yang dikirim (opsional)',
    run: async (ctx) => {
      const p = P(ctx)
      const [name, priceRaw, ...rest] = String(ctx.text || '').split('|').map((s) => s.trim())
      const price = Number(String(priceRaw || '').replace(/[.,\s]/g, ''))
      if (!name || !Number.isInteger(price)) return ctx.reply(`Format: ${p}addproduk nama|harga|isi yang dikirim\nContoh: ${p}addproduk Script Bot|100000|https://link-download\n\n"isi" boleh kosong (diproses manual).`)
      if (price < S.minPrice()) return ctx.reply(`Harga minimal ${S.rp(S.minPrice())}.`)
      const code = makeCode(name)
      const deliver = rest.join('|').trim()
      S.db().products[code] = { code, name, price, stock: null, ...(deliver ? { deliver } : {}), createdAt: Date.now() }
      S.save()
      return ctx.reply(`✅ Produk ditambahkan.\n\n🔖 Kode: ${code}\n🛍️ ${name}\n💰 ${S.rp(price)}\n🚚 ${deliver ? 'Isi dikirim otomatis setelah ACC' : 'Diproses manual'}\n\nStok per pembeli: ${p}addstok ${code} <item>\nFile: balas dokumen dengan ${p}setfile ${code}`)
    }
  },
  {
    name: 'delproduk', owner: true, desc: 'Hapus produk: delproduk kode',
    run: async (ctx) => {
      const code = String(ctx.text || '').trim().toLowerCase()
      const d = S.db()
      if (!d.products[code]) return ctx.reply(`Format: ${P(ctx)}delproduk kode`)
      if (S.activeOrdersOf(code).length) return ctx.reply(`Masih ada order aktif untuk produk ini. Selesaikan dulu lewat ${P(ctx)}pesanan.`)
      const file = S.fileOf(d.products[code])
      delete d.products[code]
      S.save()
      if (file) { try { fs.unlinkSync(file) } catch {} }
      return ctx.reply(`🗑️ Produk ${code} dihapus.`)
    }
  },
  {
    name: 'addstok', owner: true, desc: 'Tambah stok (item beda per pembeli): addstok kode item — satu item per baris',
    run: async (ctx) => {
      const lines = String(ctx.text || '').split('\n')
      const first = (lines.shift() || '').trim()
      const code = (first.split(/\s+/)[0] || '').toLowerCase()
      const pr = S.db().products[code]
      if (!pr) return ctx.reply(`Format: ${P(ctx)}addstok kode item\nBanyak item: satu item per baris.\nHapus semua stok: ${P(ctx)}addstok kode kosongkan`)
      const rest = first.slice(code.length).trim()
      if (rest.toLowerCase() === 'kosongkan' && !lines.length) { const n = (pr.stock || []).length; pr.stock = []; S.save(); return ctx.reply(`🗑️ ${n} item stok ${code} dihapus.`) }
      const items = [rest, ...lines].map((s) => s.trim()).filter(Boolean)
      if (!items.length) return ctx.reply('Itemnya kosong. Tulis item setelah kode (satu per baris).')
      if (!Array.isArray(pr.stock)) pr.stock = []
      pr.stock.push(...items)
      S.save()
      return ctx.reply(`✅ ${items.length} item ditambahkan ke ${code}. Total stok: ${pr.stock.length}`)
    }
  },
  {
    name: 'setfile', owner: true, desc: 'File produk (balas dokumen): setfile kode  |  hapus: setfile kode -',
    run: async (ctx) => {
      const { m } = ctx
      const p = P(ctx)
      const [codeRaw, flag] = String(ctx.text || '').trim().split(/\s+/)
      const pr = S.db().products[String(codeRaw || '').toLowerCase()]
      if (!pr) return ctx.reply(`Format: balas dokumen (zip/pdf) dengan ${p}setfile kode\nHapus: ${p}setfile kode -`)
      if (flag === '-') {
        const f = S.fileOf(pr)
        if (f) { try { fs.unlinkSync(f) } catch {} }
        delete pr.file; delete pr.fileName; delete pr.fileMime
        S.save()
        return ctx.reply(`🗑️ File ${pr.code} dihapus.`)
      }
      const isDoc = (x) => !!x && x.type === 'documentMessage'
      const src = isDoc(m) ? m : (isDoc(m.quoted) ? m.quoted : null)
      if (!src) return ctx.reply(`Balas dokumennya dengan ${p}setfile ${pr.code}.`)
      const buf = await src.download().catch(() => null)
      if (!buf || !buf.length) return ctx.reply('Gagal mengunduh dokumen. Coba kirim ulang.')
      const dm = (src.message && (src.message.documentMessage || (src.message.documentWithCaptionMessage && src.message.documentWithCaptionMessage.message && src.message.documentWithCaptionMessage.message.documentMessage))) || {}
      const fileName = String(dm.fileName || `${pr.code}.zip`).replace(/[^\w.\- ]+/g, '_')
      fs.mkdirSync(S.FILES_DIR, { recursive: true })
      const old = S.fileOf(pr)
      const saved = `${pr.code}-${fileName}`
      fs.writeFileSync(path.join(S.FILES_DIR, saved), buf)
      if (old && path.basename(old) !== saved) { try { fs.unlinkSync(old) } catch {} }
      pr.file = saved; pr.fileName = fileName; pr.fileMime = dm.mimetype || 'application/octet-stream'
      S.save()
      return ctx.reply(`✅ File ${fileName} (${(buf.length / 1048576).toFixed(2)} MB) disimpan untuk ${pr.code}. Terkirim otomatis setelah ACC.`)
    }
  },
  {
    name: 'setqris', owner: true, desc: 'Pasang QRIS statis: setqris <teks QRIS 000201...>  |  setqris off',
    run: async (ctx) => {
      const p = P(ctx)
      const raw = String(ctx.text || '').trim()
      if (!raw) return ctx.reply(`QRIS: ${S.qrisReady() ? '✅ terpasang' : '❌ belum dipasang'}\n\nPasang: ${p}setqris <teks QRIS statis>\n(isi QR statis, diawali 000201 — baca QR-nya pakai pembaca QR)\nHapus: ${p}setqris off`)
      if (raw.toLowerCase() === 'off') { config.set('qrisStatic', ''); return ctx.reply('🗑️ QRIS dihapus.') }
      const q = S.cleanQris(raw)
      if (!q.startsWith('000201') || !S.crcValid(q)) return ctx.reply('QRIS tidak valid (harus diawali 000201 dan utuh, tidak terpotong).')
      let merchant = '-'
      try { merchant = (S.parseTLV(q).find((x) => x.tag === '59') || {}).value || '-' } catch {}
      config.set('qrisStatic', q)
      return ctx.reply(`✅ QRIS dipasang. Merchant: ${merchant}\n\n⚠️ Hapus pesan berisi teks QRIS tadi kalau chat ini dibaca orang lain.`)
    }
  },
  { name: 'tokobantuan', owner: true, desc: 'Cara jualan (4 langkah)', run: async (ctx) => ctx.reply(S.GUIDE(P(ctx))) }
]
