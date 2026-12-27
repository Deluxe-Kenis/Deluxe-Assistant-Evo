// TOKO — proses pesanan (owner): .pesanan .accorder .tolakorder .rekap
import S from '../../lib/store/core.js'
const P = (ctx) => ctx.prefix || '.'
const cut = (str, n) => (String(str).length > n ? `${String(str).slice(0, n - 1)}…` : String(str))

export default [
  {
    name: 'pesanan', owner: true, desc: 'Pesanan yang menunggu (tap untuk ACC / tolak)',
    run: async (ctx) => {
      const p = P(ctx)
      S.expireOrders()
      const list = Object.values(S.db().orders).filter((o) => S.ACTIVE.has(o.status)).sort((a, b) => (a.status === 'waiting' ? -1 : 1) - (b.status === 'waiting' ? -1 : 1) || a.createdAt - b.createdAt)
      if (!list.length) return ctx.reply('Tidak ada pesanan yang menunggu.')
      const rows = (sub) => list.slice(0, 10).map((o) => S.row(cut(`${o.id} • ${o.name}`, 24), `${p}${sub} ${o.id}`, cut(`${S.rp(o.total)} • ${S.STATUS[o.status]}`, 72)))
      return S.send(ctx, {
        text: `*Pesanan menunggu (${list.length})*\n\n${list.map((o) => `🧾 *${o.id}* — ${o.name}\n   ${S.rp(o.total)}  |  ${S.STATUS[o.status]}  |  @${S.tagOf(o.buyer)}`).join('\n\n')}`,
        mentions: list.map((o) => o.buyer),
        buttons: [S.pick('✅ ACC', [{ title: 'Setujui pesanan', rows: rows('accorder') }]), S.pick('❌ Tolak', [{ title: 'Tolak pesanan', rows: rows('tolakorder') }])]
      })
    }
  },
  {
    name: 'accorder', owner: true, desc: 'Setujui pembayaran & kirim produk: accorder <id>',
    run: async (ctx) => {
      const p = P(ctx)
      S.expireOrders()
      const id = S.normId(String(ctx.text || '').trim().split(/\s+/)[0])
      const order = id && S.db().orders[id]
      if (!order) return ctx.reply(`Format: ${p}accorder INV-0001  (lihat ${p}pesanan)`)
      if (order.status === 'done') return ctx.reply(`${id} sudah selesai.`)
      if (!['pending', 'waiting', 'expired'].includes(order.status)) return ctx.reply(`${id} berstatus ${S.STATUS[order.status]}, tidak bisa di-ACC.`)
      const r = await S.deliver(ctx.sock, order, p)
      if (!r.ok) return ctx.reply(`⚠️ ${id} belum bisa diproses: ${r.reason}.`)
      return S.send(ctx, { text: `✅ ${id} di-ACC. ${r.item || r.file ? 'Produk terkirim ke pembeli.' : `Diproses manual — hubungi @${S.tagOf(order.buyer)}.`}`, mentions: [order.buyer] })
    }
  },
  {
    name: 'tolakorder', owner: true, desc: 'Tolak pesanan: tolakorder <id> [alasan]',
    run: async (ctx) => {
      const p = P(ctx)
      S.expireOrders()
      const [idRaw, ...why] = String(ctx.text || '').trim().split(/\s+/)
      const id = S.normId(idRaw)
      const order = id && S.db().orders[id]
      if (!order) return ctx.reply(`Format: ${p}tolakorder INV-0001 alasan`)
      if (!['pending', 'waiting', 'expired'].includes(order.status)) return ctx.reply(`${id} berstatus ${S.STATUS[order.status]}, tidak bisa ditolak.`)
      order.status = 'rejected'
      order.reason = why.join(' ').trim()
      S.save()
      await S.sendTo(ctx.sock, order.buyer, { text: `❌ *ORDER DITOLAK*\n\n🧾 ${order.id} — ${order.name}\n${order.reason ? `📝 Alasan: ${order.reason}\n` : ''}\nKalau sudah membayar, hubungi owner dengan bukti bayar.` }).catch(() => {})
      return ctx.reply(`❌ ${id} ditolak, pembeli diberi tahu.`)
    }
  },
  {
    name: 'rekap', alias: ['omset'], owner: true, desc: 'Rekap penjualan: hari ini, bulan ini, total',
    run: async (ctx) => {
      S.expireOrders()
      const d = S.db()
      const done = Object.values(d.orders).filter((o) => o.status === 'done')
      const today = S.dayKey(Date.now())
      const sum = (a) => a.reduce((x, o) => x + o.total, 0)
      const t = done.filter((o) => S.dayKey(o.doneAt) === today)
      const mo = done.filter((o) => S.dayKey(o.doneAt).startsWith(today.slice(0, 7)))
      const waiting = Object.values(d.orders).filter((o) => S.ACTIVE.has(o.status)).length
      const emptyStock = Object.values(d.products).filter((pr) => Array.isArray(pr.stock) && !pr.stock.length).map((pr) => pr.code)
      return ctx.reply(`📊 *REKAP ${S.storeName().toUpperCase()}*\n\n📅 Hari ini  : ${t.length} order • ${S.rp(sum(t))}\n🗓️ Bulan ini : ${mo.length} order • ${S.rp(sum(mo))}\n📈 Semua     : ${done.length} order • ${S.rp(sum(done))}\n⏳ Menunggu  : ${waiting}${emptyStock.length ? `\n⚠️ Stok habis: ${emptyStock.join(', ')}` : ''}\n\n_Total termasuk kode unik._`)
    }
  }
]
