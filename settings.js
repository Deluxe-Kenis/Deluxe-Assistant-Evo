// ============================================================
//  SETTINGS — semua yang sering diganti ada di file ini.
//  Nama bot, owner, thumbnail, dll juga bisa diganti lewat chat
//  (owner): .set botName Nama Baru  |  .setthumb (reply gambar)
//  Nilai dari chat disimpan di database/config.json dan MENIMPA
//  nilai di bawah. Hapus key di config.json untuk balik ke sini.
// ============================================================

// ---- Identitas (RENAME DI SINI) ----
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
global.HM_ROOT = require('path').join(import.meta.dirname, 'haimiya')

// ═══ Pengaturan fitur tambahan (dulu haimiya/settings.js) ═══// Muat .env otomatis, TANPA perlu install package tambahan (tidak butuh npm install dotenv)
try {
  const __fs = require('fs');
  const __path = require('path');
  const __envPath = __path.join(import.meta.dirname, 'haimiya', '.env');
  if (__fs.existsSync(__envPath)) {
    __fs.readFileSync(__envPath, 'utf8').split(/\r?\n/).forEach((line) => {
      const t = line.trim();
      if (!t || t.startsWith('#')) return;
      const i = t.indexOf('=');
      if (i === -1) return;
      const k = t.slice(0, i).trim();
      let v = t.slice(i + 1).trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
      if (!(k in process.env)) process.env[k] = v;
    });
  }
} catch (e) {} // diatur di settings.js (root)
global.ownername = global.ownerName || global.ownername || 'Owner' // diatur di settings.js (root)
global.ownernumber = [].concat(global.owner || [])[0] || '' // diatur di settings.js (root)
global.sessionName   = 'session'      // author stiker
global.stickerPack   = { packname: 'Haimiya MD', author: 'Haimiya' }   // dipakai fitur stiker tambahan
global.footer        = 'By Haimiya MD'   // foto thumbnail bot: link https://... ATAU path lokal './media/thumbnail.jpg' (kosong = gambar bawaan)
global.thumbnailGif = true                    // true = menu memakai GIF/video di bawah | false = hanya foto
global.thumbnailvid = './lib/media/kureza/menuv2.mp4'  // sumber GIF: link .mp4 ATAU path lokal './media/thumbnail.mp4' (link mati → otomatis foto)
global.fotoreply    = 'https://img3.pixhost.to/images/6927/798844258_media_1793795404996.jpg'   // foto reply palsu (kosong = pakai global.thumbnail). Ganti lewat .ubah reply
global.music        = 'https://cdn.nekohime.site/file/j8n4a9q4.mp4'   // voice note setelah menu ('' = nonaktif)

// ---- Alur .menu / .allmenu ----
// "Loading ." → "Loading .." → "Loading ..." → "Loading Complete ✓" (pesan di-EDIT) → menu asli → audio.
global.menuLoading      = true                // true = animasi loading sebelum menu | false = langsung menu
global.menuLoadingDelay = 500                 // jeda tiap frame animasi (milidetik)
global.menuWithAudio    = true                // true = kirim audio tepat di bawah menu | false = menu saja
global.menuAudio        = './media/menu.mp3'  // path lokal ATAU link https://... (file lokal tidak ada → pakai global.music)
global.menuAudioPtt     = false               // true = audio sebagai voice note | false = audio biasa
global.menuCommands     = ['menu', 'help', 'allmenu']   // perintah yang memakai alur ini
global.menuFlowMainOnly = true   // teks paling bawah di semua menu ('' = mati). Format WA: *tebal*, > kutipan, link. Ganti lewat chat: .custom promo <teks>


// ════════════════════════════════════════════════════════════════
//  3. MODE RICH / TAMPILAN KARTU
// ════════════════════════════════════════════════════════════════
global.richMode       = true                  // pesan bertombol/carousel | false = teks biasa
global.richHints      = true                  // petunjuk "balas pesan ini dengan angka" di kartu bertombol
global.richNative     = true                  // true = rich HTML ASLI (bawaan) | false = matikan paksa (balasan jadi teks)
global.richAutoRender = true                      // 'rich' = kartu RICH HTML | 'text' = teks biasa. Ganti lewat chat: .uimode rich / .uimode text
global.uiTheme  = 'polos'                     // tema kartu rich: koboy (bawaan) | obsidian | angker | neraka | iblis | aurora | sunset | ocean | emerald | sakura | gold | ruby | mono. Ganti lewat chat: .tema rich <nama>
global.uiCopy   = 'auto'                          // perintah yang tetap teks biasa, mis. ['ai', 'hash']
global.uiRestyle = true                      // true = bingkai ╭─「 」┃ bawaan engine lain diubah jadi gaya Haimiya (judul tebal + butir) | false = apa adanya
global.uiBotJid = '867051314767696@bot'       // JID bot untuk pesan rich (sama seperti di ytPlayer)
global.uiMenuBanner = false                   // true = banner foto di atas kartu menu rich (tema koboy: assets/koboy-banner.jpg, tema lain: thumbnail)
global.uiBanner       = false                 // false = tanpa foto banner di kartu (kartu lebih ringan, tidak kepotong saat dikirim)
global.uiNavButtons = false                   // true = tampilkan tombol native "Tap Here!" di bawah kartu menu
global.uiTapLink    = false                   // true = tap perintah di kartu membuka chat bot dengan perintah terisi (wa.me)


// ════════════════════════════════════════════════════════════════
//  4. KONTAK & SALURAN
// ════════════════════════════════════════════════════════════════
global.ig       = 'vnzgg85'
global.tele     = 'Haimiya MD'
global.saluran  = 'https://whatsapp.com/channel/0029Vb7JOvhEwEjnQgO8Ui3d'
global.wagc     = 'https://chat.whatsapp.com/FMD3px1d5iQ9cxY18SEkZs'
global.channel  = '120363424132521336@newsletter'   // JID channel untuk label "Diteruskan" ('' = nonaktif)
global.channeln = 'Haimiya MD'                 // nama channel untuk label tsb
global.linkSaluran = 'https://whatsapp.com/channel/0029VbCXvx24tRrnyYaRtd2N'   // link saluran: tombol "Saluran Resmi" & sumber link di varian menu Kureza

// ════════════════════════════════════════════════════════════════
//  5. GRUP
// ════════════════════════════════════════════════════════════════
global.antilink  = { maxWarn: 3 }             // setelah N peringatan pelanggar dikeluarkan (0 = hanya hapus + peringatan)
global.warnLimit = 3                          // batas .warn / antibadword sebelum dikeluarkan (bot harus admin)


// ════════════════════════════════════════════════════════════════
//  6. DOWNLOADER
// ════════════════════════════════════════════════════════════════
global.downloader = {
  maxMB: 80,                                  // batas ukuran file
  maxImages: 10,                              // batas foto/slide per permintaan
  ytQuality: '720',                           // 360 / 480 / 720 / 1080
  cobalt: { url: '', apiKey: '' },            // opsional (instance cobalt milikmu)
  scriptmind: true,                           // YouTube lewat scriptmind.co
  ytultra: true,                              // YouTube lewat ytultra.com
  cobaltPool: true,                           // cobalt komunitas (instances.cobalt.best)
  scrapers: true,                             // TikTok (mobile API, snaptik) & Instagram (savefromins, instaloadr)
  ytdlp: {
    path: '',                                 // kosong = otomatis
    cookies: '',                              // path cookies.txt (atau kirim lewat .ytcookies)
    proxy: '',                                // mis. 'http://user:pass@host:port' (atau .ytdlp proxy)
    autoInstall: true,
    maxMinutes: 30
  }
}


// ════════════════════════════════════════════════════════════════
//  7. API KEY  — semua kunci fitur dikumpulkan di sini
//     Isi di antara tanda kutip → simpan → restart bot.
//     Kosong = fitur terkait membalas "butuh apikey" (bot tidak crash).
// ════════════════════════════════════════════════════════════════
// ---- AI & pencarian ----
global.geminikey   = ''   // Google Gemini   → https://aistudio.google.com/apikey (gratis). Dipakai: vision/nanobanana, .aiagent, AI gambar — configura localmente
global.groqkey     = ''   // Groq            → https://console.groq.com/keys (gratis). Dipakai: .transkrip, .aiagent — configura localmente
global.aquakey     = 'SK-wmKywW4bb47ib9K8w37rhuw'                                  // Free-RestAPI    → https://free-restapi.biz.id . Dipakai: .ai-models .kimi-vision .talkingphoto .age-detection .gpt2image
global.fishkey     = ''                       // Fish Audio      → https://fish.audio (menu API Keys). Dipakai: suara AI
global.youtubekey  = ''                       // YouTube Data v3 → https://console.cloud.google.com . Dipakai: pencarian YouTube resmi

// ---- Downloader & media ----
global.loaderkey   = ''   // loader.to/savenow → https://loader.to . Dipakai: .ytmp3 .ytmp4 — configura localmente
global.topmediakey = ''     // TopMedia          → scraper media. Ganti kalau pemilik layanan memberi kunci baru — configura localmente
global.anabotkey   = 'freeApikey'             // Anabot       → https://anabot.my.id (kunci publik 'freeApikey'). Dipakai: .ringtone .izen, downloader cadangan
global.miftahkey   = 'miftah'                 // Miftahganzz  → https://api.miftahganzz.my.id (kunci publik). Dipakai: downloader Twitter cadangan
global.cukikey     = 'cuki-x'                 // Cuki API     → https://api.cuki.biz.id (kunci publik 'cuki-x'). Dipakai: .pin .pap .lahelu .susutaro .hotline dll

// ---- Maker, stiker & hiburan ----
global.lolkey      = '65663da894ff86ca7fdd8b3a'   // LoLHuman → https://api.lolhuman.xyz (Dashboard). Dipakai: .superhero .stikerwa .kannabrat .ohno .meme2 .meme3 .pacarsertifikat .facedetector
global.neoxrkey    = 'wva249cmayitsulf0nqevf'     // Neoxr    → https://api.neoxr.eu (dashboard). Dipakai ±90 fitur: .attp2 .emojimix .getmusik .carimusik .pixiv .bingimage .jadwalbola dll
global.theresavkey = 'JpLZ3'                  // Theresav → https://api.theresav.biz.id . Dipakai: .bratcewek2 .animebrat2 .animebrat3
global.fgsikey     = ''                       // FGSI     → https://fgsi.dpdns.org (format fgsiapi-xxxx). Dipakai: .sora2 dll
global.fireflykey  = ''                       // Firefly  → https://firefly.maiku.my.id . Dipakai: .pinvid .text2img .npmstalk .ytstalk
global.albykey     = ''                       // Alby     → https://albyoffc.my.id (format albymd-xxxx). Dipakai: .suppbypass
global.xrinakey    = ''                       // Xrina    → https://apiii-xrina.vercel.app (minta ke pemilik API). Dipakai: .rch (react channel)
global.btc         = ''                       // BetaBotz → https://api.betabotz.eu.org (format btz-xxxx). Dipakai fitur hasil port yang memanggil api.betabotz
global.xyro        = ''                       // Xyroinee → https://api.xyroinee.xyz (menu Profile/Dashboard). Dipakai fitur hasil port yang memanggil api.xyroinee
global.izzxdkey    = process.env.IZZXD_KEY || 'izzxd-g7vvexm'   // Izzxd → https://api.izzxd.my.id . Dipakai: .votepoll. Ganti kunci: edit di sini, atau set env IZZXD_KEY

// ---- Layanan lain ----
global.jasaotpkey  = ''                       // JasaOTP  → https://jasaotp.id (menu API). Dipakai: .nokos versi JasaOTP
global.pitucodekey = '7C0dEefbfc1'            // PituCode → https://api.pitucode.com . Dipakai: .ceknamadana (cek nama e-wallet)

// ---- Kumpulan kunci (dibaca plugin lewat global.apiKeys.<nama>) ----
global.apiKeys = {
  // kunci khusus fitur tertentu
  kyzz: 'kyzz87061175',                       // WAJIB untuk: .brat(black/green/pink/gojo/v2/vermeil/vid*) .qc .ssweb .twitstalk
  azbry: '',                                  // .spotifydl (bila API-nya meminta kunci)
  siputzx: '',
  covenant: '',                               // .melolo (bila penyedia API meminta kunci)
  obscura: '',                                // api.obscuraworks.org → .nikparser
  vercel: '', // token Vercel → .deploy (owner) — configura localmente (no subir a GitHub)
  shoppanel: '',   // reseller API panel → .produkpanel .belipanel .cekpay dst. — configura localmente
  vamx: 'vamx_live_b11467d947846ab9c3412d2059197ba6',                      // .nftoken .netflixtoken .nftv (kunci bawaan fitur; ganti kalau punya sendiri)
  rchv2: '',                                                              // .rchv2 (react channel v2, VamxAPI) -> nilai asli ada di .env (RCHV2_API_KEY)
  // dari daftar di atas
  lolhuman: global.lolkey,   betabotz: global.btc,        xyroinee: global.xyro,
  neoxr: global.neoxrkey,    cuki: global.cukikey,        anabot: global.anabotkey,   theresav: global.theresavkey,
  miftah: global.miftahkey,  fgsi: global.fgsikey,        alby: global.albykey,       xrina: global.xrinakey,
  firefly: global.fireflykey, aqua: global.aquakey,       gemini: global.geminikey,
  groq: global.groqkey,      jasaotp: global.jasaotpkey,  fishaudio: global.fishkey,  youtube: global.youtubekey,
  topmedia: global.topmediakey, loaderto: global.loaderkey, pitucode: global.pitucodekey
}


// ════════════════════════════════════════════════════════════════
//  8. ALAMAT DASAR API  (ganti kalau alamat penyedia berubah)
// ════════════════════════════════════════════════════════════════
global.APIs = {
  kyzz: 'https://api.kyzzz.xyz',
  siputzx: 'https://api.siputzx.my.id',
  azbry: 'https://api.azbry.com',
  deline: 'https://api.deline.web.id',        // .bratcewek
  rchv2: ''                                   // .rchv2 -> nilai asli ada di .env (RCHV2_URL)
}


// ════════════════════════════════════════════════════════════════
//  9. FITUR TAMBAHAN
// ════════════════════════════════════════════════════════════════
// ---- API utama fitur dari plugins.zip (±200 fitur ai/downloader/maker/game/dll) ----
// Memakai satu penyedia REST API lewat global.web + global.apikey.vxapi.
// Kunci kosong = fitur terkait membalas error dari server. Ganti global.web bila domain penyedia API kamu beda.
global.web    = 'https://api.jerexd.my.id'
global.apikey = { vxapi: 'OZIlRr2fEizs5Y1S' }

// ---- GitHub & Telegram ----
global.ghTokens = ''                          // token GitHub (classic, scope: gist + repo) → .gist .upgh/.url/.cdn .ubah
global.userGh   = ''                          // username pemilik token (repo CDN cdn1..cdn5 dibuat otomatis)
global.tgToken  = '9130034756:AAFLnSB5HFW_6aGCAYul70W9Ofb29ehnW4U'   // token bot Telegram (dari @BotFather) → .sticketele


// ════════════════════════════════════════════════════════════════
// 10. PAYMENT GATEWAY (AutoOrder QRIS)
//     Docs: https://auto-order.alxzyy.my.id/docs — QRIS otomatis (order toko, topup saldo bot, premium)
// ════════════════════════════════════════════════════════════════
global.autoorder = {
  apiKey: 'AOC-32B4A15AFEB7511213E8CBD112D2A82A8403BE533F047184',   // X-API-Key dari dashboard AutoOrder (kosong = QRIS otomatis mati)
  baseUrl: 'https://auto-order.alxzyy.my.id/api/v2',
  storageKey: '',                             // key Storage (ak_live_...) bila beda dari apiKey; kosong = pakai apiKey
  minTopup: 1000,                             // minimal topup saldo bot (Rp). Batas API: 300
  maxTopup: 1000000,                          // maksimal sekali bayar (Rp). Batas API: 10.000.000
  topupRate: 1,                               // 1 Rp = N saldo bot (money). Contoh 10 → bayar Rp1.000 dapat 10.000 money
  maxPending: 3,                              // maksimal tagihan QRIS belum dibayar per user
  premium: { 7: 5000, 30: 15000 },            // paket premium otomatis { hari: harga Rp }. {} = matikan .premqris
  nokos: true,                                // jual nomor virtual OTP (.nokos); harga dipotong dari saldo bot pembeli, modal dari saldo AutoOrder
  nokosMarkup: { percent: 10, flat: 0 }       // harga jual = (harga API × (1 + percent/100)) + flat, lalu × topupRate jadi saldo bot
}


// ════════════════════════════════════════════════════════════════
// 11. PANEL PTERODACTYL, VPS, SMM
// ════════════════════════════════════════════════════════════════
// ---- Pterodactyl multi-server (v1–v5) ----
// Dipakai: cadminv1..v5, listserverv1..v5, delserverv1..v5, serverinfov1..v5, listadminv1..v5, deladminv1..v5, gcseller, rolemanager
// Kosongkan domain/apikey server yang tidak dipakai. ownerPanels/sellers = nomor (tanpa +) yang boleh mengelola panel.
global.pterodactyl = {
  ownerPanels: [],
  sellers: [],
  server1: { domain: '', apikey: '', capikey: '', egg: 15, nestid: 5, location: 1 },
  server2: { domain: '', apikey: '', capikey: '', egg: 15, nestid: 5, location: 1 },
  server3: { domain: '', apikey: '', capikey: '', egg: 15, nestid: 5, location: 1 },
  server4: { domain: '', apikey: '', capikey: '', egg: 15, nestid: 5, location: 1 },
  server5: { domain: '', apikey: '', capikey: '', egg: 15, nestid: 5, location: 1 }
}

// ---- VPS DigitalOcean (.createvps .listvps .cekvps .delvps) ----
global.digitalocean = {
  token: '',                                  // API token DigitalOcean (kosong = fitur VPS nonaktif)
  region: 'sgp1',
  ownerPanels: [],
  sellers: []
}

// ---- SMM / suntik sosmed (.smmorder .smmservices .smmstatus) ----
global.alipshop = { baseUrl: '', apiKey: '' } // kosong = fitur SMM menampilkan peringatan belum diatur


// ════════════════════════════════════════════════════════════════
// 12. AI (.ai)
// ════════════════════════════════════════════════════════════════
global.ai = {
  provider: 'openai',                         // 'openai' (kompatibel OpenAI/OpenRouter/Groq) | 'anthropic' (Claude resmi)
  url: 'https://api.openai.com/v1/chat/completions',
  apiKey: '',                                 // ISI DI SINI. Kosong = pakai layanan gratis (Pollinations)
  model: 'gpt-4o-mini',                       // untuk anthropic mis. 'claude-sonnet-5-5'
  free: { url: 'https://gen.pollinations.ai/v1/chat/completions', model: 'openai' },
  system: 'Kamu adalah Haimiya MD, asisten WhatsApp yang ramah dan membantu. Jawab singkat, jelas, dan dalam bahasa yang dipakai pengguna.'
}


// ════════════════════════════════════════════════════════════════
// 13. LAIN-LAIN & PESAN BOT
// ════════════════════════════════════════════════════════════════
global.weather = { name: 'Jakarta, Indonesia', lat: -6.2088, lon: 106.8456 }


// ════════════════════════════════════════════════════════════════
//  14. CUSTOM LEWAT CHAT (.custom) — JANGAN dipindah, harus paling bawah
//      Menerapkan nilai dari database/custom.json di atas pengaturan di file ini.
// ════════════════════════════════════════════════════════════════
try { require('./haimiya/lib/custom').apply() } catch (e) { console.log('[custom] gagal memuat database/custom.json:', e.message) }

// ═══ Pengaturan yang dulu cuma ada di rzai/settings.js ═══          // true = hanya .menu/.allmenu polos (pilih kategori lewat tombol tidak mengulang animasi & audio)
// ---- Progres otomatis di SETIAP fitur (lib/progres.js). Atur lewat chat: .progres on|off|delete|keep|chat on|chat off ----
global.progres = true                    // true = tiap perintah menampilkan "ara ara~ ... 🌸○○○ 8%" yang naik sampai 100% saat hasil muncul
global.progresMode = 'done'              // 'done' = pesan tinggal 100% selesai | 'delete' = pesan progres dihapus setelah hasil muncul
global.progresText = 'Wait sweetie, mommy is getting ready yah😘'   // judul progres
global.progresIcon = '🌸'                // ikon di depan bar
global.progresFill = '●'                 // sel terisi
global.progresEmpty = '○'                // sel kosong
global.progresInterval = 1400            // jeda edit (ms), minimal 1000
global.progresSkip = ['progres', 'loading', 'ping', 'p', 'speed', 'runtime']
for (const [k, v] of Object.entries({
  neoxr: 'wva249cmayitsulf0nqevf',     // api.neoxr.eu   -> .attp2 .emojimix .smeme-animated .text2img3 (dan .attp/.emojitoimage/.linesticker dll)
  cuki: '',      // opsicional (default bawaan 'cuki-x') -> .gita .wormgpt .starboy .watercolortext .caribug .sendngl — configura localmente
  covenant: '',  // .melolo (isi kalau penyedia API meminta kunci)
  firefly: '',   // firefly.maiku.my.id -> .text2img .npmstalk .ytstalk — configura localmente
  obscura: '',   // api.obscuraworks.org -> .nikparser
  groq: '',      // console.groq.com (gratis) -> .transkrip — configura localmente
  vercel: '',    // token Vercel -> .deploy (owner)
  shoppanel: ''  // reseller API panel → .produkpanel .belipanel .cekpay dst. (kategori panel) — configura localmente  // reseller API panel -> .produkpanel .belipanel .cekpay dst. (kategori panel)
})) global.apiKeys[k] ??= v
for (const [k, v] of Object.entries({
  lolhuman: global.lolkey, betabotz: global.btc, xyroinee: global.xyro,
  neoxr: global.neoxrkey || global.apiKeys.neoxr || '', cuki: global.cukikey, anabot: global.anabotkey, theresav: global.theresavkey,
  miftah: global.miftahkey, fgsi: global.fgsikey, alby: global.albykey, xrina: global.xrinakey,
  firefly: global.fireflykey || global.apiKeys.firefly || '', aqua: global.aquakey, gemini: global.geminikey,
  groq: global.groqkey || global.apiKeys.groq || '', jasaotp: global.jasaotpkey, fishaudio: global.fishkey, youtube: global.youtubekey,
  topmedia: global.topmediakey, loaderto: global.loaderkey, pitucode: global.pitucodekey
})) global.apiKeys[k] ??= v

// ═══ Pengaturan utama ═══ // API key & pengaturan fitur tambahan (nilai di bawah menimpa yang sama)
global.haimiyaMess = {
  error: {
    fitur: 'Hah?! Eror?! 💢 Ini pasti gara-gara kamu yang aneh-aneh! Sana laporin ke Haimiya MD (628984646117) biar dia yang urus! 😤'
  },
  only: {
    group: 'Hmph! 😤 Fitur ini cuma bisa dipake di dalam grup ya! Jangan sok asik mau pake di sini!',
    owner: 'Fitur ini hanya dapat digunakan oleh owner.',
    admin: 'Sadar diri dong! 😤 Fitur ini khusus buat Admin grup aja. Kamu kan bukan siapa-siapa di sini!',
    badmin: 'Gimana aku mau kerja kalau aku nggak dijadiin Admin? 💢 Cepetan jadiin aku Admin dulu, baru aku bantuin!'
  }
}
global.botName   = 'Haimiya MD'
global.ownerName = 'Kureza Prjct'
global.packname  = 'Kureza'
global.author    = 'Kureza'
global.credit    = 'Kureza'   // cr: tampil di console, footer menu, & header file
global.autoCredit = true             // true = tambah baris credit di semua balasan teks & caption
global.imageWatermark = true         // true = beri watermark di pojok gambar yang dikirim bot
global.watermark = 'Kureza'   // wm: tertulis di pojok kanan bawah banner welcome/goodbye (kosongkan '' untuk menyembunyikan)

// ---- Owner & nomor bot ----
global.owner     = ['628984646117']   // nomor owner, format 62xxx tanpa +
global.ownerContact = '628984646117' // nomor untuk tombol kontak Owner di menu WhatsApp
global.botNumber     = ''              // nomor bot untuk pairing code; kosong = ditanya saat start
global.pairingNumber = ''              // alias botNumber — bisa diisi di sini atau env PAIRING_NUMBER (sama efeknya)

// ---- Platform: 'whatsapp' (default) | 'telegram' | 'both'. Bisa juga lewat env: PLATFORM=telegram node index.js ----
global.platform  = 'whatsapp'
// ---- Telegram ----
global.telegramToken = ''              // token dari @BotFather (atau env TELEGRAM_BOT_TOKEN)
global.ownerTelegram = []              // ID Telegram numerik owner, mis. ['123456789']  (cek ID lewat /myid)

// ---- Mode: 'public' (semua orang) atau 'self' (owner saja). Ganti lewat chat: .self / .public ----
global.mode      = 'public'

// ---- Prefix ----
global.prefix    = ['.', '!', '/', '#']

// ---- Thumbnail menu (GANTI DI SINI) ----
// Boleh path lokal ('./assets/thumbnail.jpg') ATAU URL gambar ('https://...jpg').
// Cara tercepat: timpa file assets/thumbnail.jpg, atau kirim gambar + caption .setthumb
global.thumbnail = './assets/thumbnail.jpg'

// ---- Send reply ---- v1 = kartu dokumen | v2 = native flow | v3 = preview link | off = teks biasa. Chat: .setreply v3
global.replyStyle = 'v1'
global.replyImage = ''          // path/URL gambar reply; kosong = ikut thumbnail. Chat: .setreplyimg
global.idSaluran = ''           // opsional: 120363xxx@newsletter -> label "diteruskan dari saluran"
global.namaSaluran = ''

// ---- Menu DEFAULT Haimiya (kartu header + blok kutipan bersih). true = tampilan utama .menu | false = pakai menu lama (kartu HTML / teks) ----
// Chat: .set rezeMenu false   |   tanpa deskripsi fitur: .set rezeMenuDesc false   |   paksa menu lama sekali: .menu rich / .menu text
global.rezeMenu = true
global.lockMenu = false       // true = tampilan .menu dikunci ke menu teks Haimiya MD (tidak bisa diganti lewat chat)
global.rezeMenuDesc = true

// Gaya menu v1 - v11, bisa diganti lewat chat: .setmenu
global.menuStyle = 'default'   // default = tampilan menu bawaan (seperti sebelumnya) | v1 - v10 = header & tombol gaya lain, isi menu tetap sama
global.menuBody  = 'Ketik .menu untuk melihat fitur'   // teks kecil di bawah judul card
global.linkChannel = 'https://whatsapp.com/channel/xxxxxxxx'  // link yang dibuka saat card ditekan

// ---- Menu RICH HTML (kartu interaktif). false = pakai menu teks lama. Ganti lewat chat: .set richMenu false ----
global.richMenu = true 
// Tema warna kartu menu: reze | neon | crimson | sakura | emerald | sunset | mono | auto (ikut warna thumbnail) | custom. Ganti lewat chat: .menutema <nama>
global.uiMode = 'text'        // 'rich' = menu & balasan perintah jadi kartu HTML | 'text' = teks biasa. Ganti lewat chat: .uimode rich / .uimode text
global.uiButton = false      // true = semua balasan perintah jadi pesan bertombol interaktif. Ganti lewat chat: .uimode button / .uimode text
global.menuTapOnly = false    // false = SEMUA fitur ada di list tap (yang butuh teks/media: tap -> bot minta isinya, lalu jalan otomatis) | true = list tap hanya fitur tanpa input
global.menuHtml = false       // false = ikut .uimode (text = menu teks, rich = kartu HTML) | true = .menu & .ping SELALU kartu HTML walau .uimode text
global.uiPlain = ['menu', 'allmenu', 'help', 'uimode', 'menutema']   // perintah yang balasannya SELALU teks biasa (tambah sendiri bila perlu)
global.botname = global.botName   // nama di kartu balasan
global.menuTheme = 'reze'
global.menuCard  = 'neon'   // 'neon' = kartu baru (tema bisa diganti) | 'classic' = kartu lama. Ganti lewat chat: .menutema engine neon|lama
global.menuHomeCap = 10    // kartu menu neon: maks fitur per kategori yang ditanam di kartu (sisanya lewat tombol "+N fitur lainnya"). Kartu terlalu berat -> kecilkan (mis. 6). 0 = tampilkan semua

// ---- Urutan kategori di menu (yang tidak terdaftar ikut di bawah, urut abjad) ----
global.categoryOrder = ['main', 'info', 'tools', 'group', 'store', 'owner']

// ---- Plugin rvo ----
// true = bot memakai platform 'Android' di payload login (sesuai plugin asli rvo). Set false kalau mau dimatikan.
global.rvoAndroidPlatform = false // dimatikan: mode Android bisa mengganggu pairing code. Boleh true setelah login berhasil kalau butuh .rvo

// ---- Wajib daftar (.daftar) sebelum pakai fitur lain. Ganti lewat chat: .set requireRegister true/false ----
global.requireRegister = true

// ---- Limit harian (fitur bertanda limit mis. .rch). Owner & premium tanpa batas. Ganti lewat chat: .set limitHarian 10 ----
global.limitHarian = 10

// ---- Misc ----
global.timezone = 'Asia/Jakarta'
// Balasan sistem gaya Haimiya MD (kotak small caps), nama otomatis mengikuti botName
const { smallcaps: _sc } = require('./lib/util')
const _bot = _sc(global.botName)
const _box = (judul, info, status) => `\`⌜ ${_sc(judul)} ⌟\`\n> ◦  ɪɴғᴏ : *${_sc(info)}*\n> ◦  sᴛᴀᴛᴜs : *_${_sc(status)}_*`
global.mess = {
  owner:   _box('akses ditolak', `fitur ini khusus owner ${_bot}`, 'hanya dapat digunakan oleh owner bot'),
  group:   _box('akses ditolak', 'fitur ini hanya dapat digunakan di dalam grup', 'silahkan gunakan perintah ini di grup'),
  private: _box('akses ditolak', 'fitur ini khusus chat pribadi', `silahkan hubungi ${_bot} via chat pribadi`),
  admin:   _box('akses ditolak', 'fitur ini khusus admin grup', 'minta promote ke admin terlebih dahulu'),
  limit:   _box('limit habis', `jatah limit harian kamu sudah habis di ${_bot}`, 'reset otomatis besok'),
  premium: _box('akses ditolak', `fitur ini khusus user premium ${_bot}`, 'hubungi owner untuk upgrade premium'),
  error:   _box('system error', 'waduh! fiturnya lagi ngambek nih', 'jangan panik, coba lagi beberapa saat ya')
}

// ---- Info promo yang ditempel di menu teks (kosongkan '' untuk menyembunyikan). Ganti lewat chat: .set menuPromo <teks> ----
global.menuPromo = [
  '*INFO WEBSITE PANEL LEGAL*',
  'https://zanspiwptero.shoppanel.my.id',
  '> LEGAL, AMAN, FAST, ANTI COLONG'
].join('\n')

// ---- Auto-follow saluran saat bot terhubung: daftar dikunci di lib/autojoin.js ----

// ---- Sewa bot per grup (plugins/owner/sewa.js). Ganti lewat chat: .setsewa on|off | anticulik on|off | harga ... ----
global.sewaSystem    = false   // true = bot hanya melayani grup yang sudah sewa (owner selalu lolos). Default false supaya grup lama tidak terblokir
global.sewaAntiCulik = false   // true = bot keluar sendiri kalau ditambahkan non-owner ke grup yang belum sewa (butuh sewaSystem true)
global.sewaHarga     = { bulan1: 10000, bulan3: 25000, bulan6: 45000, bulan12: 80000, permanen: 150000 }  // tampil di .sewa

// ---- Stabilitas: batas memori (MB) sebelum bot restart bersih. 0 = nonaktif (hanya catat). Contoh panel 1GB: 900 ----
global.maxMemoryMB = 0
global.rzplusBridge = false // versi lite: folder rzplus/ tidak disertakan

// ---- Fitur info (port Haimiya MD) ----
global.warnGrup = 4              // .warn: batas peringatan sebelum member dikeluarkan
global.apitermai = ''            // .ccinfo (detail template CapCut): API key Termai (atau env TERMAI_API_KEY)
global.cloudflareZoneId = ''     // .infosubdo (owner): Zone ID Cloudflare
global.cloudflareApiToken = ''   // .infosubdo (owner): API token Cloudflare (izin minimal Zone:DNS:Read)

// ---- Key API lirik (.lyricsdev / video lirik, rizkyrohan.ai.id). Habis kuota 1000/1000 -> ganti di sini atau lewat chat: .set lyricsKey <key> ----
global.lyricsKey = 'rohan07560f8e2de09899'

// .bratlirik: API Rzx (bisa diganti lewat chat: .set rzxApiKey <key>)
global.rzxApiUrl = 'https://api-diezy.clutch.ai.id'
global.rzxApiKey = 'rzxaiapikeybaru'

// .telesticker: token bot Telegram (dari @BotFather) untuk mengambil sticker pack. Kosong = pakai global.telegramToken / env TELEGRAM_BOT_TOKEN
global.telegramStickerToken = ''

// (izzxdApiKey tidak lagi dipakai .tomediafire; dibiarkan kalau plugin lain masih memakainya)
global.izzxdApiKey = 'izzxd-g7vvexm'

// .tomediafire: upload lewat login akun MediaFire (pakai akun khusus bot!). Bisa diganti via chat: .set mediafireEmail / .set mediafirePass
global.mediafireEmail = 'stokno44@gmail.com'
global.mediafirePass = 'ADRIAN250515'

// userhash akun catbox (opsional, untuk .catboxdel / album). Rahasia, jangan dibagikan
global.catboxUserhash = ''
