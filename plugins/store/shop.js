// TOKO — pembeli: .store (katalog) .order .beli
import QRCode from 'qrcode'
import S from '../../lib/store/core.js'

async function createOrder(ctx, pr) {
  const { m } = ctx
  const p = ctx.prefix || '.'
  const d = S.db()
  if (!S.qrisReady()) return S.send(ctx, { text: ctx.isOwner ? `QRIS belum dipasang.\nPasang: ${p}setqris <teks QRIS statis diawali 000201>` : 'Pembelian belum tersedia saat ini.' })
  const used = new Set(Object.values(d.orders).filter((o) => o.status === 'pending').map((o) => o.total))
  const free = []
  for (let u = 1; u <= S.uniqueMax(); u++) if (!used.has(pr.price + u)) free.push(u)
  if (!free.length) return S.send(ctx, { text: 'Sedang ramai, coba lagi sebentar ya.', buttons: [S.quick('🔁 Coba Lagi', `${p}beli ${pr.code}`)] })
  const unique = free[Math.floor(Math.random() * free.length)]
  const total = pr.price + unique
  d.seq += 1
  const id = `INV-${String(d.seq).padStart(4, '0')}`
  d.orders[id] = { id, code: pr.code, name: pr.name, price: pr.price, unique, total, buyer: S.buyerOf(m), ids: S.idsOf(m), chat: m.chat, status: 'pending', createdAt: Date.now() }
  S.save()
  const image = await QRCode.toBuffer(S.toDynamic(S.qrisText(), total), { width: 600, margin: 3, errorCorrectionLevel: 'M' })
  return S.send(ctx, {
    image,
    text: `🧾 *${id}* — ${pr.name}\n💳 Bayar *tepat ${S.rp(total)}* (sudah termasuk kode unik)\n⏳ Berlaku ${S.ttlMin()} menit\n\nScan QR ini, lalu kirim foto bukti dengan caption *${p}bukti*.`,
    buttons: [S.copyBtn('📋 Salin Nominal', total), S.quick('🚫 Batalkan', `${p}batalorder`)]
  })
}

async function orderFlow(ctx, direct) {
  const { m } = ctx
  const p = ctx.prefix || '.'
  const d = S.db()
  S.expireOrders()
  const [codeRaw, confirm] = String(ctx.text || '').trim().split(/\s+/)
  if (!codeRaw) return ctx.reply(`Pilih produk dari ${p}store, atau ketik ${p}beli <kode>.`)
  const pr = d.products[codeRaw.toLowerCase()]
  if (!pr) return S.send(ctx, { text: `Produk "${codeRaw}" tidak ditemukan.`, buttons: [S.quick('🛍️ Lihat Produk', `${p}store`)] })
  if (S.available(pr) <= 0) return S.send(ctx, { text: `Maaf, *${pr.name}* sedang habis.`, buttons: [S.quick('🛍️ Produk Lain', `${p}store`)] })
  const running = Object.values(d.orders).find((o) => S.isMine(o, m) && S.ACTIVE.has(o.status))
  if (running) {
    return S.send(ctx, {
      text: `Kamu masih punya order *${running.id}* (${running.name}).\n${running.status === 'pending' ? `Bayar lalu kirim ${p}bukti, atau batalkan dulu.` : 'Bukti sudah masuk, tunggu konfirmasi owner ya.'}`,
      buttons: running.status === 'pending' ? [S.quick('🚫 Batalkan Order', `${p}batalorder`)] : []
    })
  }
  if (!direct && String(confirm || '').toLowerCase() !== 'ok') {
    return S.send(ctx, { text: `🛍️ *${pr.name}*\n💰 ${S.rp(pr.price)}  |  📦 ${S.stockLabel(pr)}`, buttons: [S.quick('✅ Beli Sekarang', `${p}order ${pr.code} ok`), S.quick('⬅️ Kembali', `${p}store`)] })
  }
  return createOrder(ctx, pr)
}

export default [
  {
    name: 'store', alias: ['toko', 'shop', 'produk', 'katalog'], desc: 'Katalog toko — pilih produk lalu beli',
    run: async (ctx) => {
      const p = ctx.prefix || '.'
      S.expireOrders()
      const v = S.productListView(p, Object.values(S.db().products), `🛍️ *${S.storeName().toUpperCase()}*`)
      v.buttons = v.buttons.filter((b) => b.name !== 'quick_reply')
      v.buttons.push(S.quick('📜 Pesananku', `${p}riwayat`))
      if (ctx.isOwner) v.text += `\n\n_Owner: ${p}addproduk · ${p}pesanan · ${p}rekap · ${p}setqris · ${p}tokobantuan_`
      return S.send(ctx, v)
    }
  },
  { name: 'order', desc: 'Pesan produk: order <kode>', run: (ctx) => orderFlow(ctx, false) },
  { name: 'beli', desc: 'Beli langsung: beli <kode>', run: (ctx) => orderFlow(ctx, true) }
]
