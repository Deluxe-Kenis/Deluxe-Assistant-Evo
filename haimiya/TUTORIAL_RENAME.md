# Tutorial: Rename Bot (gampang, tanpa enkripsi)

Semua kode dan kunci di project ini **ditulis apa adanya (plaintext)** — tidak ada yang dienkripsi atau di-obfuscate.
Kunci API ada di `.env` dan `settings.js`. Jangan kirim/screenshot kedua file itu ke siapa pun.

Ada 3 level rename. Mulai dari yang paling gampang:

| Level | Cara | Untuk apa | Perlu restart? |
|------|------|-----------|----------------|
| 1 | `.custom` (dari chat) | ganti nama bot, owner, stiker, footer, link, foto, audio | Tidak (sebagian besar langsung) |
| 2 | edit `settings.js` | sama seperti level 1, tapi lewat file | Ya |
| 3 | `node scripts/rename-all.js` | ganti nama di **isi ribuan plugin** (teks balasan, menu, log) | Ya |

---

## Level 1 — Dari chat (paling gampang)

Khusus owner. Ketik:

```
.custom                      → lihat menu + nilai sekarang
.custom semua Luna Bot       → ganti nama bot + owner + stiker + footer + nama channel + persona AI sekaligus
.custom bot Luna Bot         → hanya nama bot (footer/pack/author yang masih memuat nama lama ikut disesuaikan)
.custom owner Fauzan         → nama owner
.custom pack Luna Stiker     → nama pack stiker
.custom author Fauzan        → author stiker
.custom footer By Luna Bot   → footer
.custom credit KurezaMD      → credit di header menu + watermark kartu ASCII
.custom promo Sewa bot murah → teks paling bawah menu  (.custom promo off = hapus)
.custom saluran https://...  → link saluran
.custom pesan                → ganti pesan error / khusus grup / admin / owner
```

Ganti gambar & audio:

```
Kirim foto + caption .custom thumb      → foto menu
Reply foto  → .custom reply             → foto reply
Reply video → .custom gif               → GIF/video menu   (.custom gif off = matikan)
Reply audio → .custom audio             → audio di bawah menu (.custom audio off = tanpa audio)
```

Salah ganti? `.custom reset bot` · `.custom reset semua`

Tutorial singkat ini juga ada di chat: `.custom tutor`

> Nilai dari `.custom` disimpan di `database/custom.json` dan **menimpa** `settings.js`.
> Kalau kamu mau edit lewat file (level 2/3) dan namanya tidak berubah, jalankan dulu `.custom reset semua`.

---

## Level 2 — Edit `settings.js`

Buka `settings.js`, bagian **1. IDENTITAS & STIKER**:

```js
global.botname     = 'Haimiya MD'   // nama bot
global.ownername   = 'Haimiya MD'   // nama owner
global.ownernumber = '628xxxxxxxxxx' // nomor owner utama (tanpa + / spasi)
global.prefix      = '.'
global.packname    = 'Haimiya MD'   // nama pack stiker
global.author      = 'Haimiya MD'   // author stiker
global.footer      = 'By Haimiya MD'
global.credit      = 'KurezaMD'     // credit menu + watermark kartu ASCII
```

Simpan lalu restart bot. Jangan ubah `global.sessionName` kalau bot sudah login.
Foto/GIF/audio menu ada di bagian **2. MENU & TAMPILAN** (`thumbnail`, `thumbnailvid`, `fotoreply`, `menuAudio`, `menuPromo`).

---

## Level 3 — Rename di seluruh isi script

Tulisan "Haimiya MD" masih ada di ribuan file plugin (teks balasan, judul, log). Untuk menggantinya sekaligus:

```bash
# 1) CEK DULU — tidak ada file yang berubah
node scripts/rename-all.js "Haimiya MD" "Luna Bot"

# 2) Kalau hasilnya sudah sesuai, TERAPKAN
node scripts/rename-all.js "Haimiya MD" "Luna Bot" --apply

# 3) Restart bot. Salah? batalkan:
node scripts/rename-all.js --restore
```

Di panel hosting tanpa terminal: buka **Console** panel, jalankan perintah di atas (atau `npm run rename -- "Haimiya MD" "Luna Bot" --apply`).

Yang otomatis diganti: `Haimiya MD`, `HAIMIYA MD`, `haimiya md`, `HaimiyaMD`, `haimiya_md`, `haimiya-md` → versi nama barumu.

Opsi tambahan:

| Opsi | Fungsi |
|------|--------|
| `--short Luna` | ikut ganti kata **"Haimiya"** yang berdiri sendiri (mis. `Haimiya` di nama author). Harus 1 kata, tanpa spasi |
| `--credit` | ikut ganti baris komentar kredit `// cr: ...` (default dilewati) |

Pengaman bawaan:

- File yang diubah **dicadangkan** dulu di `.rename-backup/<waktu>/` → bisa dipulihkan dengan `--restore`.
- Hasil edit **dicek sintaksnya**; kalau sebuah file jadi error, file itu dilewati (tidak diubah).
- **Nama file/folder tidak diubah**, jadi `require()` tidak akan putus.
- Tidak menyentuh: `.env`, session, `database/`, `media/`, `node_modules/`, `package-lock.json`.
- Nama baru tidak boleh mengandung tanda kutip, backtick, `\`, `$`, dan maksimal 40 karakter.

> Perintah chat `.renamesc <lama>|<baru>` (bawaan lama) juga ada, tapi lebih berisiko: bisa mengganti nama file juga.
> `rename-all.js` lebih aman karena ada cek dulu, cadangan, dan cek sintaks.

---

## Urutan yang disarankan (rename total)

1. `.custom reset semua` (hanya kalau sebelumnya pernah pakai `.custom`)
2. `node scripts/rename-all.js "Haimiya MD" "NamaBaru"` → cek → `--apply`
3. Restart bot
4. Dari chat, rapikan detail: `.custom owner ...`, `.custom credit ...`, `.custom saluran ...`, `.custom promo ...`
5. Ganti foto & audio: `.custom thumb` / `.custom audio`
6. Ketik `.menu` untuk cek hasilnya

## Yang diganti manual

- **Nomor owner**: `global.ownernumber` di `settings.js` (atau `.addowner`).
- **Nama proses PM2**: `ecosystem.config.js` (ikut diganti oleh `rename-all.js`).
- **API key**: `.env` (mis. `RCHV2_API_KEY=...`) atau bagian **7. API key** di `settings.js`. Kalau panel punya Environment Variable dengan nama sama, itu yang dipakai.

## Kalau ada masalah

| Masalah | Solusi |
|---------|--------|
| Nama di sebagian tampilan masih lama | Restart bot. Cek juga `.custom` (✎ = masih ada override) → `.custom reset semua` |
| Hasil `rename-all` tidak sesuai | `node scripts/rename-all.js --restore` |
| Nama di `.menu` tidak berubah setelah edit `settings.js` | `database/custom.json` menimpa nilainya → `.custom reset semua` |
