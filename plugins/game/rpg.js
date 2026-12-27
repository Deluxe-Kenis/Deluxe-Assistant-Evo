// cr: Haimiya MD (ide fitur RPG dari Furina MD, ditulis ulang untuk dompet koin Haimiya)
/*
 * RPG ringan — 10 fitur + 2 pembantu. Pakai dompet koin game yang sama dengan .saldo / .daily / blackjack.
 *   .bekerja   kerja serabutan                    .berkebon  tanam -> panen (30 menit)
 *   .mining    tambang (butuh nyawa)              .rob       rampok koin pemain lain (reply / tag)
 *   .mancing   memancing                          .bank      nabung/tarik koin (aman dari rob)
 *   .berburu   berburu (risiko luka)              .nebang    tebang pohon
 *   .mulung    mulung barang bekas                .ojek      narik ojek
 *   .inv       profil RPG + tas                   .jual      jual hasil (.jual all | .jual <item> [jumlah])
 * Data: wallet[<nomor>].rpg di database/games.json
 */
import _m113 from '../../lib/games/common.js'
const { wallet, save, fmt, rnd, pickRandom, num } = _m113

const MIN = 60000
const MAX_HP = 100
const REGEN_MS = 2 * MIN // +1 nyawa tiap 2 menit

// nama item -> [emoji, harga jual]
const ITEMS = {
  batu: ['🪨', 8], besi: ['⛓️', 45], emas: ['🪙', 160], berlian: ['💎', 520],
  ikan: ['🐟', 30], lele: ['🐟', 22], salmon: ['🍣', 85], hiu: ['🦈', 260],
  kelinci: ['🐇', 60], rusa: ['🦌', 150], babi: ['🐗', 120], harimau: ['🐅', 420],
  kayu: ['🪵', 12], jati: ['🌳', 55],
  botol: ['🍾', 4], kaleng: ['🥫', 5], kardus: ['📦', 6], plastik: ['🛍️', 3],
  sayur: ['🥬', 25], tomat: ['🍅', 35], cabai: ['🌶️', 50]
}

function player(m) {
  const w = wallet(m.sender, m.pushName)
  const r = w.rpg || (w.rpg = { hp: MAX_HP, hpAt: Date.now(), inv: {}, cd: {}, bank: 0, plot: null })
  const now = Date.now()
  if (r.hp < MAX_HP) { // regen nyawa
    r.hp = Math.min(MAX_HP, r.hp + Math.floor((now - (r.hpAt || now)) / REGEN_MS))
  }
  if (r.hp >= MAX_HP || !r.hpAt || now - r.hpAt >= REGEN_MS) r.hpAt = now
  return { w, r }
}
const dur = (ms) => { const s = Math.ceil(ms / 1000), mi = Math.floor(s / 60); return mi ? `${mi} menit ${s % 60} detik` : `${s} detik` }
const addItem = (r, k, n) => { if (n > 0) r.inv[k] = (r.inv[k] || 0) + n }
const lines = (got) => Object.entries(got).filter(([, n]) => n > 0).map(([k, n]) => `${ITEMS[k][0]} ${k} x${n}`).join(', ') || '—'

// cek cooldown; kalau masih panas balas pesan, return true
function cooling(r, key, ms, reply) {
  const left = (r.cd[key] || 0) + ms - Date.now()
  if (left > 0) { reply(`⏳ Masih capek. Tunggu *${dur(left)}* lagi.`); return true }
  return false
}
function needHp(r, min, reply) {
  if (r.hp < min) { reply(`❤️ Nyawamu cuma *${r.hp}/${MAX_HP}* (butuh minimal ${min}). Istirahat dulu — nyawa pulih +1 tiap 2 menit.`); return true }
  return false
}

// aktivitas "drop item": roll n kali dari tabel [item, bobot]
function roll(table, times) {
  const total = table.reduce((a, [, w]) => a + w, 0), got = {}
  for (let i = 0; i < times; i++) {
    let x = Math.random() * total
    for (const [k, w] of table) { if ((x -= w) < 0) { got[k] = (got[k] || 0) + 1; break } }
  }
  return got
}

const GATHER = {
  mining: { cd: 20, hp: 10, need: 20, icon: '⛏️', title: 'MENAMBANG', table: [['batu', 55], ['besi', 28], ['emas', 14], ['berlian', 3]], times: [4, 9], hazard: 0.12, hazardText: 'Terjadi longsor kecil di tambang!' },
  mancing: { cd: 15, hp: 0, need: 0, icon: '🎣', title: 'MEMANCING', table: [['lele', 40], ['ikan', 36], ['salmon', 20], ['hiu', 4]], times: [2, 6], hazard: 0.15, hazardText: 'Pancingmu putus, ikan kabur semua!', hazardKills: true },
  berburu: { cd: 25, hp: 10, need: 30, icon: '🏹', title: 'BERBURU', table: [['kelinci', 45], ['babi', 30], ['rusa', 20], ['harimau', 5]], times: [1, 4], hazard: 0.2, hazardText: 'Kamu diserang hewan buas dan terluka!', hazardHp: 20 },
  nebang: { cd: 20, hp: 5, need: 10, icon: '🪓', title: 'MENEBANG POHON', table: [['kayu', 80], ['jati', 20]], times: [5, 14], hazard: 0.08, hazardText: 'Dahan jatuh menimpa bahumu!', hazardHp: 10 },
  mulung: { cd: 15, hp: 0, need: 0, icon: '🗑️', title: 'MULUNG', table: [['botol', 30], ['kaleng', 25], ['kardus', 25], ['plastik', 20]], times: [8, 20], hazard: 0, hazardText: '' }
}

function gather(kind) {
  const g = GATHER[kind]
  return async ({ m, reply }) => {
    const { r } = player(m)
    if (needHp(r, g.need, reply) || cooling(r, kind, g.cd * MIN, reply)) return
    r.cd[kind] = Date.now()
    r.hp -= g.hp
    let note = ''
    let n = rnd(g.times[0], g.times[1])
    if (g.hazard && Math.random() < g.hazard) {
      note = `\n⚠️ ${g.hazardText}`
      if (g.hazardKills) { save(); return reply(`${g.icon} *${g.title}*\n${g.hazardText}\nBelum dapat apa-apa kali ini.`) }
      n = Math.max(1, Math.floor(n / 2))
      if (g.hazardHp) { r.hp = Math.max(1, r.hp - g.hazardHp); note += ` (-${g.hazardHp} ❤️)` }
    }
    const got = roll(g.table, n)
    for (const [k, c] of Object.entries(got)) addItem(r, k, c)
    save()
    return reply(`${g.icon} *${g.title}*\nHasil: ${lines(got)}${note}\n❤️ Nyawa: ${r.hp}/${MAX_HP}\n\nJual hasilnya: .jual all`)
  }
}

// 200 kejadian eksplorasi RPG acak. Semua hasil memakai dompet RPG yang sudah ada.
const RANDOM_RPG_EVENTS = [
  "Di Hutan Lumina, kamu melihat peti kayu berukir dan membantu warga mengangkat barang. (kode temuan 001)",
  "Saat menjelajah Lembah Kristal, kamu menemukan jejak kaki misterius; kamu lalu membaca prasasti kuno. (kode temuan 002)",
  "Seorang warga di Desa Awan meminta bantuan. Kamu mengantar bekal ke pos jaga dan menemukan sumur tua. (kode temuan 003)",
  "Perjalanan ke Kota Tua membawamu ke peti kayu berukir. Kamu memilih menolong penjelajah tersesat. (kode temuan 004)",
  "Di Gua Embun, kamu melihat pedagang keliling dan memperbaiki jembatan kecil. (kode temuan 005)",
  "Saat menjelajah Pantai Senja, kamu menemukan sumur tua; kamu lalu menukar barang dengan pedagang. (kode temuan 006)",
  "Seorang warga di Bukit Angin meminta bantuan. Kamu mengantar bekal ke pos jaga dan menemukan kantong koin tertinggal. (kode temuan 007)",
  "Perjalanan ke Reruntuhan Kuno membawamu ke pedagang keliling. Kamu memilih menemukan jalan pintas. (kode temuan 008)",
  "Di Danau Biru, kamu melihat tenda kosong dan mengikuti jejak cahaya. (kode temuan 009)",
  "Saat menjelajah Pasar Petualang, kamu menemukan kantong koin tertinggal; kamu lalu menukar barang dengan pedagang. (kode temuan 010)",
  "Seorang warga di Hutan Lumina meminta bantuan. Kamu memecahkan teka-teki penjaga dan menemukan penjaga gerbang. (kode temuan 011)",
  "Perjalanan ke Lembah Kristal membawamu ke tenda kosong. Kamu memilih membantu warga mengangkat barang. (kode temuan 012)",
  "Di Desa Awan, kamu melihat peta kusam dan mengikuti jejak cahaya. (kode temuan 013)",
  "Saat menjelajah Kota Tua, kamu menemukan penjaga gerbang; kamu lalu membersihkan jalur pendakian. (kode temuan 014)",
  "Seorang warga di Gua Embun meminta bantuan. Kamu menolong penjelajah tersesat dan menemukan patung batu. (kode temuan 015)",
  "Perjalanan ke Pantai Senja membawamu ke peta kusam. Kamu memilih membantu warga mengangkat barang. (kode temuan 016)",
  "Di Bukit Angin, kamu melihat burung pembawa pesan dan membaca prasasti kuno. (kode temuan 017)",
  "Saat menjelajah Reruntuhan Kuno, kamu menemukan patung batu; kamu lalu mengantar bekal ke pos jaga. (kode temuan 018)",
  "Seorang warga di Danau Biru meminta bantuan. Kamu menolong penjelajah tersesat dan menemukan jejak kaki misterius. (kode temuan 019)",
  "Perjalanan ke Pasar Petualang membawamu ke burung pembawa pesan. Kamu memilih memperbaiki jembatan kecil. (kode temuan 020)",
  "Di Hutan Lumina, kamu melihat peti kayu berukir dan menukar barang dengan pedagang. (kode temuan 021)",
  "Saat menjelajah Lembah Kristal, kamu menemukan jejak kaki misterius; kamu lalu mengantar bekal ke pos jaga. (kode temuan 022)",
  "Seorang warga di Desa Awan meminta bantuan. Kamu menemukan jalan pintas dan menemukan sumur tua. (kode temuan 023)",
  "Perjalanan ke Kota Tua membawamu ke peti kayu berukir. Kamu memilih mengikuti jejak cahaya. (kode temuan 024)",
  "Di Gua Embun, kamu melihat pedagang keliling dan menukar barang dengan pedagang. (kode temuan 025)",
  "Saat menjelajah Pantai Senja, kamu menemukan sumur tua; kamu lalu memecahkan teka-teki penjaga. (kode temuan 026)",
  "Seorang warga di Bukit Angin meminta bantuan. Kamu membantu warga mengangkat barang dan menemukan kantong koin tertinggal. (kode temuan 027)",
  "Perjalanan ke Reruntuhan Kuno membawamu ke pedagang keliling. Kamu memilih mengikuti jejak cahaya. (kode temuan 028)",
  "Di Danau Biru, kamu melihat tenda kosong dan membersihkan jalur pendakian. (kode temuan 029)",
  "Saat menjelajah Pasar Petualang, kamu menemukan kantong koin tertinggal; kamu lalu menolong penjelajah tersesat. (kode temuan 030)",
  "Seorang warga di Hutan Lumina meminta bantuan. Kamu membantu warga mengangkat barang dan menemukan penjaga gerbang. (kode temuan 031)",
  "Perjalanan ke Lembah Kristal membawamu ke tenda kosong. Kamu memilih membaca prasasti kuno. (kode temuan 032)",
  "Di Desa Awan, kamu melihat peta kusam dan mengantar bekal ke pos jaga. (kode temuan 033)",
  "Saat menjelajah Kota Tua, kamu menemukan penjaga gerbang; kamu lalu menolong penjelajah tersesat. (kode temuan 034)",
  "Seorang warga di Gua Embun meminta bantuan. Kamu memperbaiki jembatan kecil dan menemukan patung batu. (kode temuan 035)",
  "Perjalanan ke Pantai Senja membawamu ke peta kusam. Kamu memilih menukar barang dengan pedagang. (kode temuan 036)",
  "Di Bukit Angin, kamu melihat burung pembawa pesan dan mengantar bekal ke pos jaga. (kode temuan 037)",
  "Saat menjelajah Reruntuhan Kuno, kamu menemukan patung batu; kamu lalu menemukan jalan pintas. (kode temuan 038)",
  "Seorang warga di Danau Biru meminta bantuan. Kamu mengikuti jejak cahaya dan menemukan jejak kaki misterius. (kode temuan 039)",
  "Perjalanan ke Pasar Petualang membawamu ke burung pembawa pesan. Kamu memilih menukar barang dengan pedagang. (kode temuan 040)",
  "Di Hutan Lumina, kamu melihat peti kayu berukir dan memecahkan teka-teki penjaga. (kode temuan 041)",
  "Saat menjelajah Lembah Kristal, kamu menemukan jejak kaki misterius; kamu lalu membantu warga mengangkat barang. (kode temuan 042)",
  "Seorang warga di Desa Awan meminta bantuan. Kamu mengikuti jejak cahaya dan menemukan sumur tua. (kode temuan 043)",
  "Perjalanan ke Kota Tua membawamu ke peti kayu berukir. Kamu memilih membersihkan jalur pendakian. (kode temuan 044)",
  "Di Gua Embun, kamu melihat pedagang keliling dan menolong penjelajah tersesat. (kode temuan 045)",
  "Saat menjelajah Pantai Senja, kamu menemukan sumur tua; kamu lalu membantu warga mengangkat barang. (kode temuan 046)",
  "Seorang warga di Bukit Angin meminta bantuan. Kamu membaca prasasti kuno dan menemukan kantong koin tertinggal. (kode temuan 047)",
  "Perjalanan ke Reruntuhan Kuno membawamu ke pedagang keliling. Kamu memilih mengantar bekal ke pos jaga. (kode temuan 048)",
  "Di Danau Biru, kamu melihat tenda kosong dan menolong penjelajah tersesat. (kode temuan 049)",
  "Saat menjelajah Pasar Petualang, kamu menemukan kantong koin tertinggal; kamu lalu memperbaiki jembatan kecil. (kode temuan 050)",
  "Seorang warga di Hutan Lumina meminta bantuan. Kamu menukar barang dengan pedagang dan menemukan penjaga gerbang. (kode temuan 051)",
  "Perjalanan ke Lembah Kristal membawamu ke tenda kosong. Kamu memilih mengantar bekal ke pos jaga. (kode temuan 052)",
  "Di Desa Awan, kamu melihat peta kusam dan menemukan jalan pintas. (kode temuan 053)",
  "Saat menjelajah Kota Tua, kamu menemukan penjaga gerbang; kamu lalu mengikuti jejak cahaya. (kode temuan 054)",
  "Seorang warga di Gua Embun meminta bantuan. Kamu menukar barang dengan pedagang dan menemukan patung batu. (kode temuan 055)",
  "Perjalanan ke Pantai Senja membawamu ke peta kusam. Kamu memilih memecahkan teka-teki penjaga. (kode temuan 056)",
  "Di Bukit Angin, kamu melihat burung pembawa pesan dan membantu warga mengangkat barang. (kode temuan 057)",
  "Saat menjelajah Reruntuhan Kuno, kamu menemukan patung batu; kamu lalu mengikuti jejak cahaya. (kode temuan 058)",
  "Seorang warga di Danau Biru meminta bantuan. Kamu membersihkan jalur pendakian dan menemukan jejak kaki misterius. (kode temuan 059)",
  "Perjalanan ke Pasar Petualang membawamu ke burung pembawa pesan. Kamu memilih menolong penjelajah tersesat. (kode temuan 060)",
  "Di Hutan Lumina, kamu melihat peti kayu berukir dan membantu warga mengangkat barang. (kode temuan 061)",
  "Saat menjelajah Lembah Kristal, kamu menemukan jejak kaki misterius; kamu lalu membaca prasasti kuno. (kode temuan 062)",
  "Seorang warga di Desa Awan meminta bantuan. Kamu mengantar bekal ke pos jaga dan menemukan sumur tua. (kode temuan 063)",
  "Perjalanan ke Kota Tua membawamu ke peti kayu berukir. Kamu memilih menolong penjelajah tersesat. (kode temuan 064)",
  "Di Gua Embun, kamu melihat pedagang keliling dan memperbaiki jembatan kecil. (kode temuan 065)",
  "Saat menjelajah Pantai Senja, kamu menemukan sumur tua; kamu lalu menukar barang dengan pedagang. (kode temuan 066)",
  "Seorang warga di Bukit Angin meminta bantuan. Kamu mengantar bekal ke pos jaga dan menemukan kantong koin tertinggal. (kode temuan 067)",
  "Perjalanan ke Reruntuhan Kuno membawamu ke pedagang keliling. Kamu memilih menemukan jalan pintas. (kode temuan 068)",
  "Di Danau Biru, kamu melihat tenda kosong dan mengikuti jejak cahaya. (kode temuan 069)",
  "Saat menjelajah Pasar Petualang, kamu menemukan kantong koin tertinggal; kamu lalu menukar barang dengan pedagang. (kode temuan 070)",
  "Seorang warga di Hutan Lumina meminta bantuan. Kamu memecahkan teka-teki penjaga dan menemukan penjaga gerbang. (kode temuan 071)",
  "Perjalanan ke Lembah Kristal membawamu ke tenda kosong. Kamu memilih membantu warga mengangkat barang. (kode temuan 072)",
  "Di Desa Awan, kamu melihat peta kusam dan mengikuti jejak cahaya. (kode temuan 073)",
  "Saat menjelajah Kota Tua, kamu menemukan penjaga gerbang; kamu lalu membersihkan jalur pendakian. (kode temuan 074)",
  "Seorang warga di Gua Embun meminta bantuan. Kamu menolong penjelajah tersesat dan menemukan patung batu. (kode temuan 075)",
  "Perjalanan ke Pantai Senja membawamu ke peta kusam. Kamu memilih membantu warga mengangkat barang. (kode temuan 076)",
  "Di Bukit Angin, kamu melihat burung pembawa pesan dan membaca prasasti kuno. (kode temuan 077)",
  "Saat menjelajah Reruntuhan Kuno, kamu menemukan patung batu; kamu lalu mengantar bekal ke pos jaga. (kode temuan 078)",
  "Seorang warga di Danau Biru meminta bantuan. Kamu menolong penjelajah tersesat dan menemukan jejak kaki misterius. (kode temuan 079)",
  "Perjalanan ke Pasar Petualang membawamu ke burung pembawa pesan. Kamu memilih memperbaiki jembatan kecil. (kode temuan 080)",
  "Di Hutan Lumina, kamu melihat peti kayu berukir dan menukar barang dengan pedagang. (kode temuan 081)",
  "Saat menjelajah Lembah Kristal, kamu menemukan jejak kaki misterius; kamu lalu mengantar bekal ke pos jaga. (kode temuan 082)",
  "Seorang warga di Desa Awan meminta bantuan. Kamu menemukan jalan pintas dan menemukan sumur tua. (kode temuan 083)",
  "Perjalanan ke Kota Tua membawamu ke peti kayu berukir. Kamu memilih mengikuti jejak cahaya. (kode temuan 084)",
  "Di Gua Embun, kamu melihat pedagang keliling dan menukar barang dengan pedagang. (kode temuan 085)",
  "Saat menjelajah Pantai Senja, kamu menemukan sumur tua; kamu lalu memecahkan teka-teki penjaga. (kode temuan 086)",
  "Seorang warga di Bukit Angin meminta bantuan. Kamu membantu warga mengangkat barang dan menemukan kantong koin tertinggal. (kode temuan 087)",
  "Perjalanan ke Reruntuhan Kuno membawamu ke pedagang keliling. Kamu memilih mengikuti jejak cahaya. (kode temuan 088)",
  "Di Danau Biru, kamu melihat tenda kosong dan membersihkan jalur pendakian. (kode temuan 089)",
  "Saat menjelajah Pasar Petualang, kamu menemukan kantong koin tertinggal; kamu lalu menolong penjelajah tersesat. (kode temuan 090)",
  "Seorang warga di Hutan Lumina meminta bantuan. Kamu membantu warga mengangkat barang dan menemukan penjaga gerbang. (kode temuan 091)",
  "Perjalanan ke Lembah Kristal membawamu ke tenda kosong. Kamu memilih membaca prasasti kuno. (kode temuan 092)",
  "Di Desa Awan, kamu melihat peta kusam dan mengantar bekal ke pos jaga. (kode temuan 093)",
  "Saat menjelajah Kota Tua, kamu menemukan penjaga gerbang; kamu lalu menolong penjelajah tersesat. (kode temuan 094)",
  "Seorang warga di Gua Embun meminta bantuan. Kamu memperbaiki jembatan kecil dan menemukan patung batu. (kode temuan 095)",
  "Perjalanan ke Pantai Senja membawamu ke peta kusam. Kamu memilih menukar barang dengan pedagang. (kode temuan 096)",
  "Di Bukit Angin, kamu melihat burung pembawa pesan dan mengantar bekal ke pos jaga. (kode temuan 097)",
  "Saat menjelajah Reruntuhan Kuno, kamu menemukan patung batu; kamu lalu menemukan jalan pintas. (kode temuan 098)",
  "Seorang warga di Danau Biru meminta bantuan. Kamu mengikuti jejak cahaya dan menemukan jejak kaki misterius. (kode temuan 099)",
  "Perjalanan ke Pasar Petualang membawamu ke burung pembawa pesan. Kamu memilih menukar barang dengan pedagang. (kode temuan 100)",
  "Di Hutan Lumina, kamu melihat peti kayu berukir dan memecahkan teka-teki penjaga. (kode temuan 101)",
  "Saat menjelajah Lembah Kristal, kamu menemukan jejak kaki misterius; kamu lalu membantu warga mengangkat barang. (kode temuan 102)",
  "Seorang warga di Desa Awan meminta bantuan. Kamu mengikuti jejak cahaya dan menemukan sumur tua. (kode temuan 103)",
  "Perjalanan ke Kota Tua membawamu ke peti kayu berukir. Kamu memilih membersihkan jalur pendakian. (kode temuan 104)",
  "Di Gua Embun, kamu melihat pedagang keliling dan menolong penjelajah tersesat. (kode temuan 105)",
  "Saat menjelajah Pantai Senja, kamu menemukan sumur tua; kamu lalu membantu warga mengangkat barang. (kode temuan 106)",
  "Seorang warga di Bukit Angin meminta bantuan. Kamu membaca prasasti kuno dan menemukan kantong koin tertinggal. (kode temuan 107)",
  "Perjalanan ke Reruntuhan Kuno membawamu ke pedagang keliling. Kamu memilih mengantar bekal ke pos jaga. (kode temuan 108)",
  "Di Danau Biru, kamu melihat tenda kosong dan menolong penjelajah tersesat. (kode temuan 109)",
  "Saat menjelajah Pasar Petualang, kamu menemukan kantong koin tertinggal; kamu lalu memperbaiki jembatan kecil. (kode temuan 110)",
  "Seorang warga di Hutan Lumina meminta bantuan. Kamu menukar barang dengan pedagang dan menemukan penjaga gerbang. (kode temuan 111)",
  "Perjalanan ke Lembah Kristal membawamu ke tenda kosong. Kamu memilih mengantar bekal ke pos jaga. (kode temuan 112)",
  "Di Desa Awan, kamu melihat peta kusam dan menemukan jalan pintas. (kode temuan 113)",
  "Saat menjelajah Kota Tua, kamu menemukan penjaga gerbang; kamu lalu mengikuti jejak cahaya. (kode temuan 114)",
  "Seorang warga di Gua Embun meminta bantuan. Kamu menukar barang dengan pedagang dan menemukan patung batu. (kode temuan 115)",
  "Perjalanan ke Pantai Senja membawamu ke peta kusam. Kamu memilih memecahkan teka-teki penjaga. (kode temuan 116)",
  "Di Bukit Angin, kamu melihat burung pembawa pesan dan membantu warga mengangkat barang. (kode temuan 117)",
  "Saat menjelajah Reruntuhan Kuno, kamu menemukan patung batu; kamu lalu mengikuti jejak cahaya. (kode temuan 118)",
  "Seorang warga di Danau Biru meminta bantuan. Kamu membersihkan jalur pendakian dan menemukan jejak kaki misterius. (kode temuan 119)",
  "Perjalanan ke Pasar Petualang membawamu ke burung pembawa pesan. Kamu memilih menolong penjelajah tersesat. (kode temuan 120)",
  "Di Hutan Lumina, kamu melihat peti kayu berukir dan membantu warga mengangkat barang. (kode temuan 121)",
  "Saat menjelajah Lembah Kristal, kamu menemukan jejak kaki misterius; kamu lalu membaca prasasti kuno. (kode temuan 122)",
  "Seorang warga di Desa Awan meminta bantuan. Kamu mengantar bekal ke pos jaga dan menemukan sumur tua. (kode temuan 123)",
  "Perjalanan ke Kota Tua membawamu ke peti kayu berukir. Kamu memilih menolong penjelajah tersesat. (kode temuan 124)",
  "Di Gua Embun, kamu melihat pedagang keliling dan memperbaiki jembatan kecil. (kode temuan 125)",
  "Saat menjelajah Pantai Senja, kamu menemukan sumur tua; kamu lalu menukar barang dengan pedagang. (kode temuan 126)",
  "Seorang warga di Bukit Angin meminta bantuan. Kamu mengantar bekal ke pos jaga dan menemukan kantong koin tertinggal. (kode temuan 127)",
  "Perjalanan ke Reruntuhan Kuno membawamu ke pedagang keliling. Kamu memilih menemukan jalan pintas. (kode temuan 128)",
  "Di Danau Biru, kamu melihat tenda kosong dan mengikuti jejak cahaya. (kode temuan 129)",
  "Saat menjelajah Pasar Petualang, kamu menemukan kantong koin tertinggal; kamu lalu menukar barang dengan pedagang. (kode temuan 130)",
  "Seorang warga di Hutan Lumina meminta bantuan. Kamu memecahkan teka-teki penjaga dan menemukan penjaga gerbang. (kode temuan 131)",
  "Perjalanan ke Lembah Kristal membawamu ke tenda kosong. Kamu memilih membantu warga mengangkat barang. (kode temuan 132)",
  "Di Desa Awan, kamu melihat peta kusam dan mengikuti jejak cahaya. (kode temuan 133)",
  "Saat menjelajah Kota Tua, kamu menemukan penjaga gerbang; kamu lalu membersihkan jalur pendakian. (kode temuan 134)",
  "Seorang warga di Gua Embun meminta bantuan. Kamu menolong penjelajah tersesat dan menemukan patung batu. (kode temuan 135)",
  "Perjalanan ke Pantai Senja membawamu ke peta kusam. Kamu memilih membantu warga mengangkat barang. (kode temuan 136)",
  "Di Bukit Angin, kamu melihat burung pembawa pesan dan membaca prasasti kuno. (kode temuan 137)",
  "Saat menjelajah Reruntuhan Kuno, kamu menemukan patung batu; kamu lalu mengantar bekal ke pos jaga. (kode temuan 138)",
  "Seorang warga di Danau Biru meminta bantuan. Kamu menolong penjelajah tersesat dan menemukan jejak kaki misterius. (kode temuan 139)",
  "Perjalanan ke Pasar Petualang membawamu ke burung pembawa pesan. Kamu memilih memperbaiki jembatan kecil. (kode temuan 140)",
  "Di Hutan Lumina, kamu melihat peti kayu berukir dan menukar barang dengan pedagang. (kode temuan 141)",
  "Saat menjelajah Lembah Kristal, kamu menemukan jejak kaki misterius; kamu lalu mengantar bekal ke pos jaga. (kode temuan 142)",
  "Seorang warga di Desa Awan meminta bantuan. Kamu menemukan jalan pintas dan menemukan sumur tua. (kode temuan 143)",
  "Perjalanan ke Kota Tua membawamu ke peti kayu berukir. Kamu memilih mengikuti jejak cahaya. (kode temuan 144)",
  "Di Gua Embun, kamu melihat pedagang keliling dan menukar barang dengan pedagang. (kode temuan 145)",
  "Saat menjelajah Pantai Senja, kamu menemukan sumur tua; kamu lalu memecahkan teka-teki penjaga. (kode temuan 146)",
  "Seorang warga di Bukit Angin meminta bantuan. Kamu membantu warga mengangkat barang dan menemukan kantong koin tertinggal. (kode temuan 147)",
  "Perjalanan ke Reruntuhan Kuno membawamu ke pedagang keliling. Kamu memilih mengikuti jejak cahaya. (kode temuan 148)",
  "Di Danau Biru, kamu melihat tenda kosong dan membersihkan jalur pendakian. (kode temuan 149)",
  "Saat menjelajah Pasar Petualang, kamu menemukan kantong koin tertinggal; kamu lalu menolong penjelajah tersesat. (kode temuan 150)",
  "Seorang warga di Hutan Lumina meminta bantuan. Kamu membantu warga mengangkat barang dan menemukan penjaga gerbang. (kode temuan 151)",
  "Perjalanan ke Lembah Kristal membawamu ke tenda kosong. Kamu memilih membaca prasasti kuno. (kode temuan 152)",
  "Di Desa Awan, kamu melihat peta kusam dan mengantar bekal ke pos jaga. (kode temuan 153)",
  "Saat menjelajah Kota Tua, kamu menemukan penjaga gerbang; kamu lalu menolong penjelajah tersesat. (kode temuan 154)",
  "Seorang warga di Gua Embun meminta bantuan. Kamu memperbaiki jembatan kecil dan menemukan patung batu. (kode temuan 155)",
  "Perjalanan ke Pantai Senja membawamu ke peta kusam. Kamu memilih menukar barang dengan pedagang. (kode temuan 156)",
  "Di Bukit Angin, kamu melihat burung pembawa pesan dan mengantar bekal ke pos jaga. (kode temuan 157)",
  "Saat menjelajah Reruntuhan Kuno, kamu menemukan patung batu; kamu lalu menemukan jalan pintas. (kode temuan 158)",
  "Seorang warga di Danau Biru meminta bantuan. Kamu mengikuti jejak cahaya dan menemukan jejak kaki misterius. (kode temuan 159)",
  "Perjalanan ke Pasar Petualang membawamu ke burung pembawa pesan. Kamu memilih menukar barang dengan pedagang. (kode temuan 160)",
  "Di Hutan Lumina, kamu melihat peti kayu berukir dan memecahkan teka-teki penjaga. (kode temuan 161)",
  "Saat menjelajah Lembah Kristal, kamu menemukan jejak kaki misterius; kamu lalu membantu warga mengangkat barang. (kode temuan 162)",
  "Seorang warga di Desa Awan meminta bantuan. Kamu mengikuti jejak cahaya dan menemukan sumur tua. (kode temuan 163)",
  "Perjalanan ke Kota Tua membawamu ke peti kayu berukir. Kamu memilih membersihkan jalur pendakian. (kode temuan 164)",
  "Di Gua Embun, kamu melihat pedagang keliling dan menolong penjelajah tersesat. (kode temuan 165)",
  "Saat menjelajah Pantai Senja, kamu menemukan sumur tua; kamu lalu membantu warga mengangkat barang. (kode temuan 166)",
  "Seorang warga di Bukit Angin meminta bantuan. Kamu membaca prasasti kuno dan menemukan kantong koin tertinggal. (kode temuan 167)",
  "Perjalanan ke Reruntuhan Kuno membawamu ke pedagang keliling. Kamu memilih mengantar bekal ke pos jaga. (kode temuan 168)",
  "Di Danau Biru, kamu melihat tenda kosong dan menolong penjelajah tersesat. (kode temuan 169)",
  "Saat menjelajah Pasar Petualang, kamu menemukan kantong koin tertinggal; kamu lalu memperbaiki jembatan kecil. (kode temuan 170)",
  "Seorang warga di Hutan Lumina meminta bantuan. Kamu menukar barang dengan pedagang dan menemukan penjaga gerbang. (kode temuan 171)",
  "Perjalanan ke Lembah Kristal membawamu ke tenda kosong. Kamu memilih mengantar bekal ke pos jaga. (kode temuan 172)",
  "Di Desa Awan, kamu melihat peta kusam dan menemukan jalan pintas. (kode temuan 173)",
  "Saat menjelajah Kota Tua, kamu menemukan penjaga gerbang; kamu lalu mengikuti jejak cahaya. (kode temuan 174)",
  "Seorang warga di Gua Embun meminta bantuan. Kamu menukar barang dengan pedagang dan menemukan patung batu. (kode temuan 175)",
  "Perjalanan ke Pantai Senja membawamu ke peta kusam. Kamu memilih memecahkan teka-teki penjaga. (kode temuan 176)",
  "Di Bukit Angin, kamu melihat burung pembawa pesan dan membantu warga mengangkat barang. (kode temuan 177)",
  "Saat menjelajah Reruntuhan Kuno, kamu menemukan patung batu; kamu lalu mengikuti jejak cahaya. (kode temuan 178)",
  "Seorang warga di Danau Biru meminta bantuan. Kamu membersihkan jalur pendakian dan menemukan jejak kaki misterius. (kode temuan 179)",
  "Perjalanan ke Pasar Petualang membawamu ke burung pembawa pesan. Kamu memilih menolong penjelajah tersesat. (kode temuan 180)",
  "Di Hutan Lumina, kamu melihat peti kayu berukir dan membantu warga mengangkat barang. (kode temuan 181)",
  "Saat menjelajah Lembah Kristal, kamu menemukan jejak kaki misterius; kamu lalu membaca prasasti kuno. (kode temuan 182)",
  "Seorang warga di Desa Awan meminta bantuan. Kamu mengantar bekal ke pos jaga dan menemukan sumur tua. (kode temuan 183)",
  "Perjalanan ke Kota Tua membawamu ke peti kayu berukir. Kamu memilih menolong penjelajah tersesat. (kode temuan 184)",
  "Di Gua Embun, kamu melihat pedagang keliling dan memperbaiki jembatan kecil. (kode temuan 185)",
  "Saat menjelajah Pantai Senja, kamu menemukan sumur tua; kamu lalu menukar barang dengan pedagang. (kode temuan 186)",
  "Seorang warga di Bukit Angin meminta bantuan. Kamu mengantar bekal ke pos jaga dan menemukan kantong koin tertinggal. (kode temuan 187)",
  "Perjalanan ke Reruntuhan Kuno membawamu ke pedagang keliling. Kamu memilih menemukan jalan pintas. (kode temuan 188)",
  "Di Danau Biru, kamu melihat tenda kosong dan mengikuti jejak cahaya. (kode temuan 189)",
  "Saat menjelajah Pasar Petualang, kamu menemukan kantong koin tertinggal; kamu lalu menukar barang dengan pedagang. (kode temuan 190)",
  "Seorang warga di Hutan Lumina meminta bantuan. Kamu memecahkan teka-teki penjaga dan menemukan penjaga gerbang. (kode temuan 191)",
  "Perjalanan ke Lembah Kristal membawamu ke tenda kosong. Kamu memilih membantu warga mengangkat barang. (kode temuan 192)",
  "Di Desa Awan, kamu melihat peta kusam dan mengikuti jejak cahaya. (kode temuan 193)",
  "Saat menjelajah Kota Tua, kamu menemukan penjaga gerbang; kamu lalu membersihkan jalur pendakian. (kode temuan 194)",
  "Seorang warga di Gua Embun meminta bantuan. Kamu menolong penjelajah tersesat dan menemukan patung batu. (kode temuan 195)",
  "Perjalanan ke Pantai Senja membawamu ke peta kusam. Kamu memilih membantu warga mengangkat barang. (kode temuan 196)",
  "Di Bukit Angin, kamu melihat burung pembawa pesan dan membaca prasasti kuno. (kode temuan 197)",
  "Saat menjelajah Reruntuhan Kuno, kamu menemukan patung batu; kamu lalu mengantar bekal ke pos jaga. (kode temuan 198)",
  "Seorang warga di Danau Biru meminta bantuan. Kamu menolong penjelajah tersesat dan menemukan jejak kaki misterius. (kode temuan 199)",
  "Perjalanan ke Pasar Petualang membawamu ke burung pembawa pesan. Kamu memilih memperbaiki jembatan kecil. (kode temuan 200)",
];

const cmds = []
const add = (name, alias, desc, run) => cmds.push({ platform: 'whatsapp', name, alias, category: 'game', desc, run })

add('bekerja', ['kerjarpg', 'serabutan'], 'RPG: kerja serabutan, dapat koin', async ({ m, reply }) => {
  const { w, r } = player(m)
  if (needHp(r, 10, reply) || cooling(r, 'kerja', 30 * MIN, reply)) return
  r.cd.kerja = Date.now(); r.hp -= 5
  const job = pickRandom(['kuli bangunan', 'kasir minimarket', 'kurir paket', 'tukang parkir', 'barista', 'penjaga warnet', 'tukang cat', 'admin olshop'])
  const pay = rnd(150, 420)
  w.coin += pay; save()
  return reply(`💼 *BEKERJA*\nKamu jadi *${job}* hari ini.\n💰 Upah: +${fmt(pay)} koin\n❤️ Nyawa: ${r.hp}/${MAX_HP}`)
})
add('mining', ['nambang', 'tambang'], 'RPG: menambang batu, besi, emas, berlian', gather('mining'))
add('mancing', ['memancing'], 'RPG: memancing ikan', gather('mancing'))
add('berburu', ['buru'], 'RPG: berburu hewan (berisiko)', gather('berburu'))
add('nebang', ['tebang'], 'RPG: menebang pohon dapat kayu', gather('nebang'))
add('mulung', ['memulung'], 'RPG: mulung barang bekas', gather('mulung'))

add('ojek', ['ngojek', 'narikojek'], 'RPG: narik ojek, dapat koin + tip', async ({ m, reply }) => {
  const { w, r } = player(m)
  if (needHp(r, 10, reply) || cooling(r, 'ojek', 30 * MIN, reply)) return
  r.cd.ojek = Date.now(); r.hp -= 5
  const trips = rnd(2, 6)
  let pay = 0
  for (let i = 0; i < trips; i++) pay += rnd(40, 90)
  const tip = Math.random() < 0.3 ? rnd(30, 120) : 0
  w.coin += pay + tip; save()
  return reply(`🛵 *NGOJEK*\nOrderan selesai: *${trips}x*\n💰 Ongkos: +${fmt(pay)}${tip ? `\n🎁 Tip: +${fmt(tip)}` : ''}\n❤️ Nyawa: ${r.hp}/${MAX_HP}`)
})

add('berkebon', ['kebun', 'bertani'], 'RPG: tanam lalu panen setelah 30 menit', async ({ m, reply }) => {
  const { r } = player(m)
  const GROW = 30 * MIN
  if (!r.plot) {
    r.plot = { at: Date.now() }; save()
    return reply('🌱 *BERKEBON*\nBibit sudah ditanam! Panen setelah *30 menit* dengan .berkebon lagi.')
  }
  const left = r.plot.at + GROW - Date.now()
  if (left > 0) return reply(`🌱 Tanamanmu belum siap. Tunggu *${dur(left)}* lagi.`)
  const got = roll([['sayur', 55], ['tomat', 30], ['cabai', 15]], rnd(6, 14))
  for (const [k, c] of Object.entries(got)) addItem(r, k, c)
  r.plot = { at: Date.now() }; save() // otomatis tanam lagi
  return reply(`🌾 *PANEN!*\nHasil: ${lines(got)}\n🌱 Bibit baru otomatis ditanam (siap 30 menit lagi).\n\nJual hasilnya: .jual all`)
})

add('rob', ['rampok', 'robery'], 'RPG: rampok koin pemain lain (reply / tag)', async ({ m, reply, prefix, sock }) => {
  const { w, r } = player(m)
  const target = m.quoted?.sender || (m.contextInfo?.mentionedJid || [])[0]
  if (!target) return reply(`Reply atau tag korban: ${prefix}rob @tag`)
  const victim = wallet(target)
  if (victim === w) return reply('Mau merampok diri sendiri? 🗿')
  if (needHp(r, 30, reply) || cooling(r, 'rob', 60 * MIN, reply)) return
  if ((victim.coin || 0) < 300) return reply('😅 Korbannya miskin (koin di dompet < 300). Cari target lain.')
  r.cd.rob = Date.now()
  if (Math.random() < 0.45) {
    const take = Math.min(1500, Math.floor(victim.coin * rnd(5, 20) / 100))
    victim.coin -= take; w.coin += take; save()
    return reply(`🥷 *ROB BERHASIL!*\nKamu menggasak *${fmt(take)}* koin.\n💰 Saldo: ${fmt(w.coin)}\n\n_Tips: simpan koin di .bank supaya aman dari rob._`)
  }
  const fine = Math.min(w.coin, rnd(100, 300))
  w.coin -= fine; victim.coin += fine; r.hp = Math.max(1, r.hp - 15); save()
  return reply(`🚔 *ROB GAGAL!*\nKamu ketahuan, didenda *${fmt(fine)}* koin (diberikan ke korban) dan terluka (-15 ❤️).\n❤️ Nyawa: ${r.hp}/${MAX_HP}`)
})

add('bank', ['bankcek', 'banknabung', 'banktarik', 'atm'], 'RPG: bank (.bank | .bank nabung <jumlah/all> | .bank tarik <jumlah/all>)', async ({ m, args, reply, prefix, command }) => {
  const { w, r } = player(m)
  let act = String(args[0] || '').toLowerCase(), val = args[1]
  if (command === 'banknabung') { act = 'nabung'; val = args[0] }
  if (command === 'banktarik') { act = 'tarik'; val = args[0] }
  if (!['nabung', 'tarik', 'depo', 'wd'].includes(act)) {
    return reply(`🏦 *BANK*\n💰 Dompet: ${fmt(w.coin)}\n🏦 Tabungan: ${fmt(r.bank)}\n\n${prefix}bank nabung <jumlah|all>\n${prefix}bank tarik <jumlah|all>\n_Koin di bank aman dari rob._`)
  }
  const from = ['nabung', 'depo'].includes(act) ? 'coin' : 'bank'
  const src = from === 'coin' ? w : r
  const n = /^all$/i.test(val || '') ? src[from] : num(val, 0)
  if (!(n > 0)) return reply('Masukkan jumlah yang valid, contoh: .bank nabung 500')
  if (n > src[from]) return reply(`❌ ${from === 'coin' ? 'Koin di dompet' : 'Saldo bank'} tidak cukup (${fmt(src[from])}).`)
  if (from === 'coin') { w.coin -= n; r.bank += n } else { r.bank -= n; w.coin += n }
  save()
  return reply(`🏦 ${from === 'coin' ? 'Menabung' : 'Menarik'} *${fmt(n)}* koin berhasil.\n💰 Dompet: ${fmt(w.coin)}\n🏦 Tabungan: ${fmt(r.bank)}`)
})

add('inv', ['inventory', 'tas', 'profilrpg'], 'RPG: lihat profil, nyawa, dan tas', async ({ m, reply }) => {
  const { w, r } = player(m); save()
  const items = Object.entries(r.inv).filter(([k, n]) => n > 0 && ITEMS[k])
  const total = items.reduce((a, [k, n]) => a + ITEMS[k][1] * n, 0)
  const bag = items.length ? items.map(([k, n]) => `• ${ITEMS[k][0]} ${k} x${n}`).join('\n') : '_Tas kosong. Coba .mining, .mancing, .nebang..._'
  return reply(`🎒 *PROFIL RPG — ${m.pushName || 'Kamu'}*\n❤️ Nyawa: ${r.hp}/${MAX_HP}\n💰 Dompet: ${fmt(w.coin)}\n🏦 Bank: ${fmt(r.bank)}\n\n*Tas*\n${bag}\n\n💵 Nilai jual tas: ${fmt(total)}`)
})

add('jual', ['sell'], 'RPG: jual hasil tas (.jual all | .jual <item> [jumlah])', async ({ m, args, reply, prefix }) => {
  const { w, r } = player(m)
  const what = String(args[0] || '').toLowerCase()
  if (!what) return reply(`Contoh:\n${prefix}jual all\n${prefix}jual emas\n${prefix}jual kayu 10`)
  let gain = 0, sold = []
  const sell = (k, n) => { gain += ITEMS[k][1] * n; r.inv[k] -= n; sold.push(`${ITEMS[k][0]} ${k} x${n}`) }
  if (what === 'all') {
    for (const k of Object.keys(r.inv)) if (ITEMS[k] && r.inv[k] > 0) sell(k, r.inv[k])
  } else {
    if (!ITEMS[what]) return reply('❌ Item tidak dikenal. Lihat tasmu dengan .inv')
    const have = r.inv[what] || 0
    const n = args[1] ? (/^all$/i.test(args[1]) ? have : num(args[1], 0)) : have
    if (!(n > 0) || n > have) return reply(`❌ Kamu hanya punya ${have} ${what}.`)
    sell(what, n)
  }
  if (!sold.length) return reply('🎒 Tasmu kosong, tidak ada yang bisa dijual.')
  w.coin += gain; save()
  return reply(`💵 *TERJUAL*\n${sold.join('\n')}\n\n💰 Pendapatan: +${fmt(gain)} koin\n💰 Saldo: ${fmt(w.coin)}`)
})

add('petualangan', ['adventure', 'rpgrandom', 'jelajah'], 'RPG: jelajah dan temui 200 kejadian acak', async ({ m, reply }) => {
  const { w, r } = player(m)
  if (cooling(r, 'petualangan', 3 * MIN, reply)) return
  r.cd.petualangan = Date.now()
  const event = pickRandom(RANDOM_RPG_EVENTS)
  const roll = Math.random()
  let message = ''
  if (roll < 0.58) {
    const gain = rnd(80, 360)
    w.coin += gain
    message = `🎁 Keberuntungan! Kamu mendapat +${fmt(gain)} koin.`
  } else if (roll < 0.82) {
    const item = pickRandom(Object.keys(ITEMS))
    const amount = rnd(1, 3)
    addItem(r, item, amount)
    message = `🎒 Kamu menemukan ${ITEMS[item][0]} *${item} x${amount}*.`
  } else if (roll < 0.94) {
    const heal = rnd(4, 12)
    r.hp = Math.min(MAX_HP, r.hp + heal)
    message = `❤️ Kamu beristirahat dan memulihkan ${heal} nyawa. (${r.hp}/${MAX_HP})`
  } else {
    const fine = Math.min(w.coin, rnd(20, 90))
    w.coin -= fine
    message = `🌧️ Perjalanan kurang beruntung. Kamu kehilangan ${fmt(fine)} koin.`
  }
  save()
  return reply(`🧭 *PETUALANGAN ACAK*\n${event}\n\n${message}\n\n❤️ Nyawa: ${r.hp}/${MAX_HP}\n💰 Dompet: ${fmt(w.coin)}\n🎒 Cek barang: .inv\n⏳ Cooldown: 3 menit`)
})

export default cmds
