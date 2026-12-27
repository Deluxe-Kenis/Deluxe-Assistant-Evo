# Sewa bot per grup (port dari Reze AI)

File: `plugins/owner/sewa.js` · data: `database/sewa.json` · gate: `handler.js` (sebelum `ctx` dibuat) · setelan: `settings.js` (`sewaSystem`, `sewaAntiCulik`, `sewaHarga`)

## Perintah
Owner:
- `.addsewa <hari|1b|permanen>` (di grup) · `.addsewa <link grup> <hari|permanen>` (alias `.addsewagc`)
- `.renewsewa [hari]` · `.renewsewa <link> <hari>` (alias `.renewsewagc`, `.perpanjangsewa`)
- `.delsewa [no|id|link]` (alias `.delsewagc`) · `.listsewa` (alias `.listsewagc`)
- `.setsewa on|off` · `.setsewa anticulik on|off` · `.setsewa harga <1|3|6|12|permanen> <nominal>` · `.setsewa bebas` (grup ini bebas sewa)

Semua user: `.sewa` (info harga) · `.ceksewa` (status sewa grup ini, alias `.ceksewagc`)

## Cara kerja
- Default **OFF**: grup lama tidak terblokir. Setelah `.setsewa on`, grup yang belum sewa tidak dilayani (owner selalu lolos; `.sewa`, `.ceksewa`, `.owner` tetap jalan).
- Pengecek tiap 1 menit (hanya saat sistem ON): pengingat saat sisa <= 3 hari, saat habis bot pamit lalu keluar grup dan record dihapus.
- Anti culik (`.setsewa anticulik on`): bot ditambahkan non-owner ke grup belum sewa -> keluar sendiri. Kalau pelaku tidak bisa diverifikasi (LID), bot tidak keluar.

## Beli sewa (pembayaran manual, bukan dari Rzx) — `plugins/owner/sewapay.js`
Pembeli (di grup yang mau disewa): `.buysewa` (daftar paket) · `.buysewa <1|3|6|12|permanen>` (buat pesanan + info bayar) · `.bayar <id>` (kirim/reply gambar bukti) · `.batalsewa <id>`
Owner: `.accsewa <id>` (sewa aktif otomatis + grup diberi tahu) · `.tolaksewa <id> [alasan]` · `.ordersewa` (daftar menunggu)
Atur metode bayar sendiri:
- `.setpayment add DANA | 0812xxxx | Nama Pemilik` · `.setpayment del <no>` · `.setpayment` (lihat)
- `.setpayment qris` (kirim/reply gambar QRIS) · `.setpayment qris off`
- `.setpayment kodeunik on|off` (total + 1–99 supaya mudah dicocokkan) · `.setpayment ttl <menit>` · `.setpayment catatan <teks>`
Alur: pembeli pesan -> transfer sesuai info -> `.bayar <id>` + bukti -> bukti diteruskan ke semua owner -> owner `.accsewa <id>` -> sewa aktif. Pesanan belum bayar kedaluwarsa otomatis (default 60 menit), owner tetap bisa ACC kalau pembeli transfer telat. Data: `database/sewa_order.json`, `database/sewa-qris.jpg`.
