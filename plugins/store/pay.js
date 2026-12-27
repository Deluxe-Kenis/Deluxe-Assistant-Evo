// TOKO — pembayaran (pembeli): .bukti .batalorder .riwayat
import S from '../../lib/store/core.js'
const isImg = (x) => !!x && x.type === 'imageMessage'

export default [
  {
    name: 'bukti', desc: 'Kirim bukti bayar (kirim/balas foto dengan caption .bukti)',
    run: async (ctx) => {
      const { sock, m } = ctx
      const p = ctx.prefix || '.'
      S.expireOrders()
      const mine = Object.values(S.db().orders).filter((o) => S.isMine(o, m)).sort((a, b) => b.createdAt - a.createdAt)
      const order = mine.find((o) => S.ACTIVE.has(o.status)) || mine.find((o) => o.status === 'expired' && Date.now() - o.createdAt < S.LATE_PROOF_HOURS * 3600000)
      if (!order) return ctx.reply(`Belum ada order aktif. Pilih produk dulu di ${p}store.`)
      if (order.status === 'waiting') return ctx.reply(`Bukti *${order.id}* sudah terkirim. Tunggu konfirmasi owner ya.`)
      const source = isImg(m) ? m : (isImg(m.quoted) ? m.quoted : null)
      if (!source) return ctx.reply(`Kirim *foto* bukti bayar dengan caption *${p}bukti*, atau balas fotonya dengan *${p}bukti*.`)
      const buf = await source.download().catch(() => null)
      if (!buf || !buf.length) return ctx.reply('Gagal mengunduh foto. Coba kirim ulang.')
      const sent = await S.notifyOwners(sock, {
        image: buf, mentions: [order.buyer],
        text: `📥 *BUKTI BAYAR*${order.status === 'expired' ? ' _(order sempat kedaluwarsa, cek mutasi!)_' : ''}\n\n🧾 ${order.id}\n🛍️ ${order.name}\n💳 ${S.rp(order.total)}\n👤 @${S.tagOf(order.buyer)}`,
        buttons: [S.quick('✅ ACC', `${p}accorder ${order.id}`), S.quick('❌ Tolak', `${p}tolakorder ${order.id}`)]
      })
      if (!sent) return ctx.reply('Gagal meneruskan bukti ke owner. Hubungi owner langsung ya.')
      order.status = 'waiting'
      order.proofAt = Date.now()
      S.save()
      return ctx.reply(`✅ Bukti *${order.id}* sudah diteruskan ke owner. Produk dikirim ke chat pribadi setelah dikonfirmasi 🙏`)
    }
  },
  {
    name: 'batalorder', alias: ['batalbayar'], desc: 'Batalkan order yang belum dibayar',
    run: async (ctx) => {
      S.expireOrders()
      const all = Object.values(S.db().orders).filter((o) => S.isMine(o, ctx.m))
      const order = all.find((o) => o.status === 'pending')
      if (!order) return ctx.reply(all.find((o) => o.status === 'waiting') ? 'Bukti sudah terkirim, hubungi owner kalau mau membatalkan.' : 'Tidak ada order yang bisa dibatalkan.')
      order.status = 'cancelled'
      S.save()
      return ctx.reply(`🚫 Order ${order.id} dibatalkan.`)
    }
  },
  {
    name: 'riwayat', alias: ['cekorder', 'riwayatorder'], desc: 'Status & riwayat pesananmu',
    run: async (ctx) => {
      const p = ctx.prefix || '.'
      S.expireOrders()
      const mine = Object.values(S.db().orders).filter((o) => S.isMine(o, ctx.m)).sort((a, b) => b.createdAt - a.createdAt).slice(0, S.HISTORY_LIMIT)
      if (!mine.length) return S.send(ctx, { text: 'Kamu belum punya pesanan.', buttons: [S.quick('🛍 Lihat Produk', `${p}store`)] })
      return S.send(ctx, {
        text: `*Pesananmu*\n\n${mine.map((o) => `🧾 *${o.id}* — ${o.name}\n   ${S.rp(o.total)}  |  ${S.STATUS[o.status] || o.status}  |  ${S.ago(o.createdAt)}`).join('\n\n')}`,
        buttons: [S.quick('🛍 Lihat Produk', `${p}store`), ...(mine.some((o) => o.status === 'pending') ? [S.quick('🚫 Batalkan Order', `${p}batalorder`)] : [])]
      })
    }
  }
]
