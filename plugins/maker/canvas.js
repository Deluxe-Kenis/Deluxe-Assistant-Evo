// Semua fitur canvas dalam satu file. Isi tiap fitur ada di lib/canvas/<file>.mjs
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const LIST = [
  // [perintah, alias, kategori, deskripsi, file]
  ['balogo', [], 'maker', "Logo gaya Blue Archive", 'balogo'],
  ['fakedev7', [], 'maker', "Fake developer tema Python", 'fakedev7'],
  ['fakegrup', [], 'maker', "Mockup grup WhatsApp iOS", 'fakegrup'],
  ['fakestory2', [], 'maker', "Fake Instagram Story satu gambar", 'fakestory2'],
  ['fakestory3', [], 'maker', "Fake Instagram Story dengan teks", 'fakestory3'],
  ['fakestory4', [], 'maker', "Fake Instagram Story dua gambar", 'fakestory4'],
  ['fakewaip', [], 'maker', "Mockup percakapan WhatsApp iPhone", 'fakewaip'],
  ['igstory', [], 'maker', "Simulasi Instagram Story", 'igstory'],
  ['igstoryimg', [], 'maker', "Layout Instagram Story dari gambar", 'igstoryimg'],
  ['iqcpink', [], 'maker', "Fake Quote iOS style pink", 'iqcpink'],
  ['kalender', [], 'maker', "Kalender bergambar", 'kalender'],
  ['levelcard', [], 'maker', "Kartu level pengguna", 'levelcard'],
  ['sroast', [], 'maker', "Stiker roast", 'sroast'],
  ['tiktokchat', [], 'maker', "Fake chat TikTok", 'tiktokchat'],
  // ---- dipindah dari FURINA-MD V22 (mockup palsu) ----
  ['fakewafat', [], 'maker', "Fake kartu duka/wafat (reply foto) — Nama|Lahir|Wafat", 'fakewafat'],
  ['fakedana', [], 'maker', "Fake saldo DANA — .fakedana 1000000", 'fakedana'],
  ['fakedev', [], 'maker', "Fake developer: foto bulat + teks melengkung + mahkota", 'fakedev'],
  ['fakelobbyml', [], 'maker', "Fake lobby Mobile Legends (reply foto + nick)", 'fakelobbyml'],
  ['fakecall', ['fakecallwa'], 'maker', "Fake panggilan WhatsApp — Nama|Durasi|Tipe (reply foto)", 'fakecall'],
  ['fakeig', [], 'maker', "Fake profil Instagram — Username|Post|Pengikut|Mengikuti|Bio", 'fakeig'],
  ['fakenotif', [], 'maker', "Fake notifikasi WhatsApp — Nama|Isi pesan", 'fakenotif'],
  ['faketwit', [], 'maker', "Fake tweet (via API anabot)", 'faketwit'],
  // ---- dipindah dari Haimiya AI V16 ----
  ["animedate", [], 'maker', "Kalender rilis anime musim ini (Spring/Summer/Fall/Winter)", "animedate.mjs"],
  ["animereco", [], 'maker', "Dapat rekomendasi anime berdasarkan genre atau top rating", "animereco.mjs"],
  ["animeseason", [], 'maker', "Info lengkap anime musim ini (Spring/Summer/Fall/Winter) + statistik", "animeseason.mjs"],
  ["animetrailer", [], 'maker', "Cari dan share trailer / PV anime terbaru dari YouTube", "animetrailer.mjs"],
  ["animewall", [], 'maker', "Dapatkan random wallpaper anime HD dari berbagai series", "animewall.mjs"],
  ["waifu.pics", [], 'maker', "Fitur canvas waifu.pics", "animewall.mjs"],
  ["neko-reimu", [], 'maker', "Fitur canvas neko-reimu", "animewall.mjs"],
  ["anischedule", [], 'maker', "Menampilkan jadwal tayang anime musim ini (ambil dari API livechart)", "anischedule.mjs"],
  ["character", [], 'maker', "Cari profil karakter anime dari MyAnimeList", "character.mjs"],
  ["afinitasml", [], 'maker', "Bikin card afinitas ML dari fotomu", "afinitasml.mjs"],
  ["afinitasml2", [], 'maker', "Bikin card afinitas ML (versi 2) dari fotomu", "afinitasml2.mjs"],
  ["angelnick", [], 'maker', "Bikin card angel nick dari fotomu", "angelnick.mjs"],
  ["attp", [], 'maker', "Fitur canvas attp", "attp.mjs"],
  ["bahlil", [], 'maker', "Membuat sticker brat dengan papan Bahlil", "bahlil.cjs"],
  ["basket", [], 'maker', "Buat gambar basket dengan nama custom", "basket.mjs"],
  ["bgapi", [], 'maker', "Fitur canvas bgapi", "bgapi.mjs"],
  ["bratanime4", [], 'maker', "Membuat sticker anime chibi dengan teks brat style", "bratanime4.cjs"],
  ["bratblueai", [], 'maker', "Hehe~ Rzx Bot buatin sticker karakter Blue Archive dengan speech bubble brat style~ ⭐", "bratblueai.cjs"],
  ["bratemon", [], 'maker', "Membuat sticker Doraemon dengan teks di papan", "bratemon.cjs"],
  ["bratextra", [], 'maker', "Bikin brat versi custom", "bratextra.cjs"],
  ["bratfilter", [], 'maker', "Sticker anime dengan 3 kotak teks", "bratfilter.cjs"],
  ["bratlocal", [], 'maker', "Bikin brat versi lokal (Gojo & Vermeil)", "bratlocal.cjs"],
  ["bratrb", [], 'maker', "Buat sticker teks transparan gaya brat", "bratrb.cjs"],
  ["buatquotes", [], 'maker', "Membuat gambar quote bertema anime secara custom.", "buatquotes.mjs"],
  ["l", [], 'maker', "Fitur canvas l", "buatquotes.mjs"],
  ["gojo", [], 'maker', "Fitur canvas gojo", "buatquotes.mjs"],
  ["yuji", [], 'maker', "Fitur canvas yuji", "buatquotes.mjs"],
  ["denji", [], 'maker', "Fitur canvas denji", "buatquotes.mjs"],
  ["thorfin", [], 'maker', "Fitur canvas thorfin", "buatquotes.mjs"],
  ["naruto", [], 'maker', "Fitur canvas naruto", "buatquotes.mjs"],
  ["light", [], 'maker', "Fitur canvas light", "buatquotes.mjs"],
  ["higuruma", [], 'maker', "Fitur canvas higuruma", "buatquotes.mjs"],
  ["calledit", [], 'maker', "Membuat edit gambar call WhatsApp dari foto yang dikirim pengguna", "calledit.mjs"],
  ["commentquote", [], 'maker', "Fitur canvas commentquote", "commentquote.mjs"],
  ["cyberspider", [], 'maker', "Bikin card cyber spider dari fotomu", "cyberspider.mjs"],
  ["darkangel", [], 'maker', "Bikin card dark angel dari fotomu", "darkangel.mjs"],
  ["darkness", [], 'maker', "Beri efek gelap pada gambar", "darkness.mjs"],
  ["dymc", [], 'maker', "Buat gambar dengan efek dynamic circular text", "dymc.mjs"],
  ["ektp", [], 'maker', "Bikin gambar e-KTP palsu", "ektp.mjs"],
  ["facepalm", [], 'maker', "Bikin gambar facepalm dari fotomu", "facepalm.mjs"],
  ["fakeatm", [], 'maker', "Bikin fake kartu ATM (buat konten/gaguan doang)", "fakeatm.mjs"],
  ["fakebankjago", [], 'maker', "Membuat gambar chat iPhone style", "fakebankjago.mjs"],
  ["fakedev2", [], 'maker', "Bikin gambar fakedev 2 dari fotomu", "fakedev2.mjs"],
  ["fakedev3", [], 'maker', "Bikin gambar fakedev 3 dari fotomu", "fakedev3.mjs"],
  ["fakedev4", [], 'maker', "Bikin gambar fakedev 4 dari fotomu", "fakedev4.mjs"],
  ["fakefbkomen", [], 'maker', "Bikin gambar komentar palsu facebook", "fakefbkomen.mjs"],
  ["fakeff2", [], 'maker', "Bikin gambar banner Fake FF (Solo 2)", "fakeff2.mjs"],
  ["fakeidcard", [], 'maker', "Bikin fake ID Card (buat konten/gaguan doang)", "fakeidcard.mjs"],
  ["fakeijazah", [], 'maker', "Bikin fake ijazah (buat konten/gaguan doang)", "fakeijazah.mjs"],
  ["fakeijin", [], 'maker', "Bikin fake surat ijin (buat konten/gaguan doang)", "fakeijin.mjs"],
  ["fakekarcis", [], 'maker', "Bikin fake karcis bioskop (buat konten/gaguan doang)", "fakekarcis.mjs"],
  ["fakekartupelajar", [], 'maker', "Bikin fake kartu pelajar (buat konten/gaguan doang)", "fakekatubelajat.mjs"],
  ["fakenikah", [], 'maker', "Bikin fake sertifikat nikah (buat konten/gaguan doang)", "fakenikah.mjs"],
  ["fakepaspor", [], 'maker', "Bikin fake paspor (buat konten/gaguan doang)", "fakepaspor.mjs"],
  ["fakeprofileff", ["profileff2"], 'maker', "Fitur canvas fakeprofileff", "fakeprofileff.mjs"],
  ["fakesertifikat", [], 'maker', "Bikin fake sertifikat penghargaan (buat konten/gaguan doang)", "fakesertifikat.mjs"],
  ["fakesp", [], 'maker', "Bikin fake surat panggilan (buat konten/gaguan doang)", "fakesp.mjs"],
  ["faketiket", [], 'maker', "Bikin fake tiket pesawat (buat konten/gaguan doang)", "faketiket.mjs"],
  ["fakewa", [], 'maker', "Bikin profil WhatsApp palsu~", "fakewa.cjs"],
  ["ImgBB", [], 'maker', "Fitur canvas ImgBB", "fakewa.cjs"],
  ["Litterbox", [], 'maker', "Fitur canvas Litterbox", "fakewa.cjs"],
  ["Catbox", [], 'maker', "Fitur canvas Catbox", "fakewa.cjs"],
  ["Uguu", [], 'maker', "Fitur canvas Uguu", "fakewa.cjs"],
  ["fmeme", [], 'maker', "Membuat meme interaktif berbasis canvas teks polisi", "fmeme.mjs"],
  ["img2ios", [], 'maker', "Bikin gambarmu menjadi gaya foto iOS", "img2ios.mjs"],
  ["iqcmerah", [], 'maker', "Membuat Fake Quote iOS style tema merah, teks panjang + WEmoji.", "iqcmerah.mjs"],
  ["iqcwin", [], 'maker', "Fitur canvas iqcwin", "iqcwindows.mjs"],
  ["iqcwmp", [], 'maker', "Fitur canvas iqcwmp", "iqcwmp.mjs"],
  ["jmk48", [], 'maker', "Bikin gambarmu jadi member JMK48", "jmk48.mjs"],
  ["juaraml", [], 'maker', "Bikin sertifikat juara Mobile Legends", "juaraml.mjs"],
  ["katabgwindah", [], 'maker', "Tulis teks di atas gambar sticky-note", "katabgwindah.mjs"],
  ["mvp", [], 'maker', "Buat sertifikat MVP", "mvp.mjs"],
  ["nokia", [], 'maker', "Buat meme nokia", "nokia.mjs"],
  ["notesanime", [], 'maker', "Buat quote gaya catatan tulisan tangan di buku notes ala anime", "notesanime.cjs"],
  ["p302", [], 'maker', "Buat logo 3D metal (p302)", "o-p302.mjs"],
  ["profileff", [], 'maker', "Buat gambar profil FF keren", "o-profileff.mjs"],
  ["postermusic", ["postermusicvid","postermusicimg","pmvid","postermusik","postermusikvid","postermusikimg"], 'maker', "Fitur canvas postermusic", "postermusic.mjs"],
  ["postermusic3", ["postermusic3vid","postermusik3","postermusik3vid"], 'maker', "Fitur canvas postermusic3", "postermusic3.mjs"],
  ["postermusicv2", ["postermusikv2","postermusic2","postermusik2","posterlagu","dfy"], 'maker', "Fitur canvas postermusicv2", "postermusicv2.mjs"],
  ["smemevid", [], 'maker', "Membuat sticker meme dari video", "smemevid.cjs"],
  ["typogaleri", [], 'maker', "Bikin video typography galeri 1:1 gaya editorial (reply media)", "typogaleri.cjs"],
  ["typogaleri2", [], 'maker', "Bikin video typography galeri dari video/foto (reply media)", "typogaleri2.cjs"],
  ["vos", [], 'maker', "Membuat kartu kata-kata HD dengan foto profil WhatsApp pengirim.", "vos.mjs"],
  ["vosv2", [], 'maker', "Membuat gambar kata-kata tema Windows Media Player HD tanpa nama dan foto profil.", "vosv2.mjs"],
  ["liveios", ["livephoto","fotolive","photoliveios","livequote"], 'maker', "Fitur canvas liveios", "liveios.mjs"],
  ["removebgvid", ["rmbgvid","nobgvid","hapusbgvid","greenscreen","rmgreenscreen","chromakey"], 'tools', "Hapus background video (AI / chroma key) jadi webm, mov, atau stiker", "removebgvid.mjs"],
  ["liriklagu", ["tolirik"], 'lirik', "Ubah audio jadi video lirik (reply audio, pilih tema 1/2/3)", "liriklagu.mjs"],
]

const { wrapPlugin } = require('../../lib/plugins.js')
const cache = new Map()
const load = (file) => {
  if (!cache.has(file)) cache.set(file, import(`../../lib/canvas/${file.includes('.') ? file : file + '.mjs'}`).then((mod) => {
    const d = mod.default
    if (typeof d === 'function') return d
    if (d && typeof d.handler === 'function') return wrapPlugin(d.config || {}, d.handler) // format CJS Rzx: { config, handler }
    throw new Error('format plugin canvas tidak dikenali: ' + file)
  }).catch((e) => { cache.delete(file); throw e }))
  return cache.get(file)
}

const ENTRIES = LIST.map(([name, alias, category, desc, file]) => ({
  name, alias, category, desc,
  async run(ctx) {
    const handler = await load(file)
    const m = ctx.m || {}
    const sock = ctx.sock || ctx.conn || global.mainSock
    const text = String(ctx.text || '')
    const prefix = ctx.prefix || '.'
    const command = ctx.command || name
    const reply = ctx.reply || (async value => sock.sendMessage(m.chat, { text: String(value) }, { quoted: m.msg || m }))
    const adapted = Object.assign(Object.create(Object.getPrototypeOf(m)||Object.prototype), m, { text, body:text, args:text.split(/\s+/).filter(Boolean), prefix, command, reply, msg:m.msg||m, key:m.key||m.msg?.key, pushName:m.pushName||ctx.pushName||'User', react:m.react || (async e => m.key && sock.sendMessage(m.chat,{react:{text:e,key:m.key}})), download:m.download?.bind(m), quoted:m.quoted, isGroup:m.isGroup ?? String(m.chat||'').endsWith('@g.us') })
    return handler(adapted, { ...ctx, sock, conn:sock, text, prefix, command, reply, Reply:reply })
  }
}))

// Balasan tema .liriklagu (angka 1/2/3 tanpa prefix) ditangani handler.js lewat hasSession/intercept
const bare = (j) => String(j || '').split('@')[0].split(':')[0]
const ll = ENTRIES.find((e) => e.name === 'liriklagu')
if (ll) {
  ll.hasSession = (m) => !!globalThis.__tolirikUserPending?.has(`${m.chat}|${bare(m.sender)}`)
  ll.intercept = async ({ sock, m }) => {
    const mod = await import('../../lib/canvas/liriklagu.mjs')
    return typeof mod.before === 'function' ? mod.before(m, { sock, conn: sock }) : false
  }
}
export default ENTRIES
