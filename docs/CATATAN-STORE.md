# Toko (Store) — versi simpel, dari Reze AI v16

Kode: `lib/store/core.js` + `plugins/store/{shop,pay,admin,manage}.js`. Data: `database/store.json`, file produk: `database/store-files/`.

## Cara jualan (4 langkah)
1. `.setqris <teks QRIS statis>` (diawali 000201)
2. `.addproduk nama|harga|isi yang dikirim`   contoh: `.addproduk Script Bot|100000|https://link-download`
3. Pembeli: `.store` → tap produk → Beli → bayar QRIS → `.bukti` (kirim/balas foto)
4. Bukti masuk ke chat owner → tekan ACC → produk terkirim otomatis ke pembeli

## Perintah
Pembeli: `store` `order` `beli` `bukti` `batalorder` `riwayat`
Owner: `addproduk` `delproduk` `addstok` `setfile` `setqris` `pesanan` `accorder` `tolakorder` `rekap` `tokobantuan`

Opsional: `.addstok kode item` (item beda tiap pembeli, satu per baris) · `.setfile kode` (balas dokumen/zip) · ubah produk = `.delproduk` lalu `.addproduk` lagi.
Config opsional: `storeName`, `storeTtlMin` (15), `storeUniqueMax` (99), `storeMinPrice` (1000).
