# Menu HTML (port dari Haimiya MD Lite tap-ui)

- lib/neonmenu-card.js : kartu menu HTML versi tap — tiap fitur = baris dengan tombol ▶ (ketuk = langsung jalan), daftar fitur selalu terbuka, tombol cepat (Ping / Semua Menu / Owner), panel STATUS BOT (uptime hidup, gauge ping/memori/CPU). Banner tetap gaya Rapi (16:9).
- lib/neonmenu.js      : tap fitur butuh teks/media -> menjalankan `.isi <perintah>`; tambah sendStatus() untuk kartu status.
- lib/richmenu.js      : `global.menuHtml = true` -> `.menu` selalu kartu HTML walau `.uimode text`.
- lib/menu.js          : header menu teks ada bar memori.
- plugins/main/ping.js: blok `ping` sekarang kartu status (`.ping .speed .uptime .runtime`), gagal -> kotak teks. `.status` (owner) tidak diubah.
- case.js              : case `uptime`/`runtime` dihapus (pindah ke ping).
- settings.js          : `menuTapOnly = false` (semua fitur ada di list tap) dan `menuHtml = false` (baru; false = ikut .uimode, true = paksa kartu HTML walau .uimode text).

## Promo di menu
- `global.menuPromo` (settings.js) tampil di kartu menu HTML (di atas footer) dan di menu teks. URL bisa diketuk untuk disalin. Kosongkan '' untuk menyembunyikan, atau ganti lewat chat: `.set menuPromo <teks>`.

## Autojoin
- `global.autoJoinChannels` (settings.js) diisi 4 saluran. Dijalankan lib/autojoin.js saat bot terhubung; gagal follow hanya dicatat di log, bot tetap jalan. Kosongkan `[]` untuk mematikan.

## Banner
- Kartu menu HTML tanpa banner (kode banner sudah dihapus).

## Perbaikan stabilitas
- lib/rich-rvo/uidoc.cjs ditambahkan (dibutuhkan richui.cjs; sebelumnya hilang di Rapi sehingga pengiriman kartu selalu jatuh ke pengirim cadangan).
- lib/richmenu.js: kartu dipaksa saat .uimode text hanya kalau `menuHtml` benar-benar `true` (nilai kosong/hilang = ikut .uimode).
- Sudah diuji: .menu / .menu <kategori> / .allmenu / .ping / .uimode (rich, text, button, input salah, non-owner) tanpa error.

## Ukuran kartu menu
- Ikon ▶ per baris fitur diganti segitiga CSS (bukan SVG tiap baris): kartu menu turun dari ±272 KB ke ±223 KB. Tampilan sama.
- Batas ukuran: `global.menuMaxKB` (default 300). Lewat batas -> otomatis versi ringkas (tanpa deskripsi). Log kirim: baris `[NEONMENU] terkirim ... KB` di console.

## Ganti tampilan menu lewat `.setmenu` (owner)
- `.setmenu text` — menu & balasan teks biasa
- `.setmenu rich` — buka daftar pilihan rich (v1 / v2 / v3)
- `.setmenu rich v1` — menu kartu HTML neon (tema warna: `.menutema`)
- `.setmenu rich v2` — menu kartu HTML Rzplus (datar & bersih)
- `.setmenu rich v3` — menu kartu HTML gelap-merah + welcome splash, profil, info bot, cari kategori (desain dari Kaneki MD, di-rename untuk Reze). Template: `lib/rich-rvo/richv3.html`, pengirim: `lib/richmenu-v3.js`, config `menuCard = v3`. Beda dengan `.setmenu v3` (gaya tombol)
- `.setrich v1` / `.setrich v2` / `.setrich v3` — jalan pintas yang sama (`.setmenurich` juga bisa)
- `.setmenu default` = tampilan bawaan (screenshot). `.setmenu v1` … `v10` = header & tombol gaya lain, ISI menu sama (info bot + kategori).
Langsung aktif tanpa restart. Mode text/rich sama dengan `.uimode text|rich`. Skin Rzplus: `lib/rich-rvo/polos.css` (v2) dan `rzplus.css` (Blue Glass, jalan pintas `.setmenu rzplus`).

## Menu gaya Stenly untuk semua .setmenu v1 - v11
- `lib/stenlymenu.js`: isi menu (Info bot + daftar perintah bertanda `>` per kategori + tombol halaman) dipakai SEMUA gaya `.setmenu v1` s/d `v11`. Header & tombol tetap mengikuti gaya yang dipilih (gambar, GIF, dokumen, card lokasi, dll).
- `lib/menustyle.js`: render() dipecah jadi `layout()` (header + tombol per gaya) + render(); ditambah gaya `v11`.
- Aktif selama `.uimode` default. Mau kembali ke menu Reze lama: `.uimode rich`/`.uimode text` atau `.set rezeMenu`.
- `settings.js`: `menuStyle` default `v11`.
