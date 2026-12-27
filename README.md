# Haimiya MD

## Jalankan (Node 20+)
    npm install
    node index.js      # masukkan nomor bot, pairing code muncul di terminal

## Struktur
    index.js      koneksi WhatsApp / Telegram
    handler.js    pemrosesan pesan (guard grup -> plugin -> case.js)
    settings.js   nama bot, owner, prefix, gaya menu, dll
    case.js       perintah gaya switch-case
    plugins/      fitur: SATU FILE = SATU FITUR, nama folder = kategori menu
    lib/          kode pendukung (lihat docs/LIB.md)
    rzai/          engine fitur Rzai, dipakai plugins/rezeai (jangan dipindah)
    assets/       gambar, video, font
    database/     data bot (json)
    library/      paket pendukung (am-render, groupCall)
    docs/         semua dokumentasi (LIB, menu, sewa, store, tools)

## Mau mengubah apa?
| Keperluan | Buka |
|---|---|
| Nama bot, owner, prefix | settings.js |
| Tampilan .menu | lib/rezemenu.js (fungsi sendStenly) |
| Fitur grup (antiswgc, antitagsw) | lib/group/guard.js |
| Tambah perintah | plugins/<kategori>/ |

## Menambah fitur
Buat plugins/<kategori>/nama.js:

    module.exports = { name: 'halo', desc: '...', async run({ reply }) { await reply('hai') } }

Cari fitur: cari nama perintahnya sebagai nama file, misalnya plugins/group/antiswgc.js.
Plugin otomatis terbaca (hot reload), tidak perlu didaftarkan.
Nama file diawali _ akan diabaikan (cocok untuk menonaktifkan sementara).


## RPG Acak
- `.petualangan` / `.rpgrandom` / `.jelajah`: menjelajah dengan 200 variasi kejadian acak, hadiah koin, item, pemulihan nyawa, atau kejadian kurang beruntung. Cooldown 3 menit.

## Auto-follow saluran

Saat tersambung, nomor bot otomatis mengikuti saluran WhatsApp developer (daftar di `lib/autojoin.js`). Fitur ini dikunci.

## Format ESM (plugins x case)

Butuh Node.js 22.12 atau lebih baru.

Plugin baru (`plugins/<kategori>/nama.js`):

```js
import config from '../../lib/config.js'

export default {
  name: 'halo',
  category: 'tools',
  async run({ reply }) { await reply('Halo!') }
}
```

Case tetap ditambahkan di dalam `switch (command)` pada `case.js`.

## Gabungan Haimiya MD
- Fitur utama: plugins/, case.js. Fitur tambahan: folder haimiya/ (lewat lib/haimiya-bridge.cjs).
- Perintah bentrok: versi utama yang dipakai. Daftar fitur tambahan: .menuhaimiya
- Pengaturan nama/owner/prefix: settings.js. API key fitur tambahan: haimiya/settings.js
- Jalankan: npm install lalu npm start (Node 22.12+)
