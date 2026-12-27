#!/usr/bin/env node
// cr: haimiya md saca
// =====================================================================
//  scripts/set-identity.js — ganti NAMA BOT, THUMBNAIL FOTO, dan/atau
//  THUMBNAIL VIDEO/GIF langsung di settings.js (bukan lewat
//  database/custom.json seperti .custom chat).
//
//  Pemakaian (jalankan di folder bot, lewat terminal / console panel):
//    node scripts/set-identity.js --name "Luna Bot"
//    node scripts/set-identity.js --thumb "./media/thumbnail.jpg"
//    node scripts/set-identity.js --thumb "https://link-foto.jpg/x.jpg"
//    node scripts/set-identity.js --video "./media/thumbnail.mp4"
//    node scripts/set-identity.js --video "https://link-video.mp4"
//    node scripts/set-identity.js --video off              -> matikan GIF/video menu (balik ke foto saja)
//    node scripts/set-identity.js --name "Luna Bot" --thumb "https://link-foto.jpg" --video "https://link-video.mp4"
//    node scripts/set-identity.js --show                   -> tampilkan nilai sekarang, tanpa ubah apa pun
//    node scripts/set-identity.js --restore                -> batalkan penerapan terakhir
//
//  Yang dijaga otomatis:
//    • settings.js dicadangkan dulu ke .identity-backup/<waktu>/ sebelum ditulis
//    • Hasil edit diperiksa sintaksnya (vm.Script) — kalau jadi error, file TIDAK ditulis
//    • Hanya baris "global.botname", "global.thumbnail", "global.thumbnailvid",
//      dan "global.thumbnailGif" yang disentuh — komentar di ujung baris, dan baris
//      lain di settings.js, tidak berubah
//    • --video otomatis menyalakan global.thumbnailGif = true (dipakai lib/thumb.js
//      buat tahu kapan GIF/video dikirim di bawah menu, bukan cuma foto diam);
//      --video off mematikannya lagi (thumbnailGif = false), link/path lama dibiarkan
//    • Link thumbnail/video divalidasi harus diawali https:// ; path lokal harus diawali ./ atau /
//    • --name TIDAK mengubah ownername/pack/author/credit (beda dengan .custom semua di chat,
//      yang sengaja ikut mengganti turunannya). Script ini murni settings.js, apa adanya.
// =====================================================================
'use strict'

const fs = require('fs')
const path = require('path')
const vm = require('vm')

const ROOT = path.join(__dirname, '..')
const SETTINGS = path.join(ROOT, 'settings.js')
const BACKUP_ROOT = path.join(ROOT, '.identity-backup')

const log = (...a) => console.log(...a)
const die = (msg) => { console.error('\n❌ ' + msg + '\n'); process.exit(1) }

// ── argumen ────────────────────────────────────────────────────────────────
const argv = process.argv.slice(2)
const flag = (n) => argv.includes(n)
const opt = (n) => {
  const i = argv.findIndex((a) => a === n || a.startsWith(n + '='))
  if (i < 0) return null
  if (argv[i].includes('=')) return argv[i].split('=').slice(1).join('=')
  return argv[i + 1] !== undefined ? argv[i + 1] : null
}

function help() {
  log(fs.readFileSync(__filename, 'utf8').split('\n').slice(2, 29).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'))
}

if (flag('--help') || flag('-h')) { help(); process.exit(0) }
if (!fs.existsSync(SETTINGS)) die('settings.js tidak ditemukan di ' + SETTINGS)

// ── restore ────────────────────────────────────────────────────────────────
if (flag('--restore')) {
  if (!fs.existsSync(BACKUP_ROOT)) die('Belum ada cadangan (.identity-backup tidak ada).')
  const dirs = fs.readdirSync(BACKUP_ROOT).filter((d) => fs.statSync(path.join(BACKUP_ROOT, d)).isDirectory()).sort()
  if (!dirs.length) die('Belum ada cadangan.')
  const last = dirs[dirs.length - 1]
  const src = path.join(BACKUP_ROOT, last, 'settings.js')
  if (!fs.existsSync(src)) die('Cadangan ' + last + ' rusak (settings.js tidak ada di dalamnya).')
  fs.copyFileSync(src, SETTINGS)
  fs.rmSync(path.join(BACKUP_ROOT, last), { recursive: true, force: true })
  log(`\n✅ settings.js dikembalikan dari cadangan ${last}. Restart bot.\n`)
  process.exit(0)
}

// ── baca nilai sekarang (regex, bukan require — settings.js punya side effect seperti baca .env) ──
let content = fs.readFileSync(SETTINGS, 'utf8')

const RE_NAME = /^global\.botname(\s*)=(\s*)'([^']*)'(.*)$/m
const RE_THUMB = /^global\.thumbnail(\s*)=(\s*)'([^']*)'(.*)$/m
const RE_VIDEO = /^global\.thumbnailvid(\s*)=(\s*)'([^']*)'(.*)$/m
const RE_GIF = /^global\.thumbnailGif(\s*)=(\s*)(true|false)(.*)$/m

function current() {
  const n = content.match(RE_NAME)
  const t = content.match(RE_THUMB)
  const v = content.match(RE_VIDEO)
  const g = content.match(RE_GIF)
  return {
    name: n ? n[3] : null,
    thumb: t ? t[3] : null,
    video: v ? v[3] : null,
    videoOn: g ? g[3] === 'true' : null
  }
}

if (flag('--show')) {
  const cur = current()
  log('\n📋 Nilai sekarang di settings.js:')
  log('   nama bot  :', cur.name === null ? '(baris tidak ditemukan)' : `"${cur.name}"`)
  log('   thumbnail :', cur.thumb === null ? '(baris tidak ditemukan)' : `"${cur.thumb}"`)
  log('   video/gif :', cur.video === null ? '(baris tidak ditemukan)' : `"${cur.video}"${cur.videoOn === null ? '' : cur.videoOn ? ' (aktif)' : ' (mati, foto saja)'}`)
  log('')
  process.exit(0)
}

const newName = opt('--name')
const newThumb = opt('--thumb')
const newVideoRaw = opt('--video')

if (newName === null && newThumb === null && newVideoRaw === null) {
  help()
  log('\nTidak ada yang diubah — kasih --name, --thumb, dan/atau --video. Contoh di atas.\n')
  process.exit(0)
}

// ── validasi ───────────────────────────────────────────────────────────────
if (newName !== null) {
  const v = String(newName).trim()
  if (!v) die('--name tidak boleh kosong.')
  if (v.length > 40) die('--name kepanjangan (maks 40 karakter, sama seperti batas .custom bot).')
  if (v.includes("'")) die("--name tidak boleh mengandung tanda kutip tunggal (').")
}
if (newThumb !== null) {
  const v = String(newThumb).trim()
  if (!v) die('--thumb tidak boleh kosong. Mau kembali ke gambar bawaan? pakai: --thumb ""')
  const isUrl = /^https?:\/\//i.test(v)
  const isLocal = /^\.?\//.test(v)
  if (!isUrl && !isLocal) die('--thumb harus link (diawali https://) atau path lokal (diawali ./ atau /).')
  if (v.includes("'")) die("--thumb tidak boleh mengandung tanda kutip tunggal (').")
}

// --video off/mati/kosong = matikan GIF/video (thumbnailGif=false), path/link lama dibiarkan apa adanya
const videoOff = newVideoRaw !== null && /^(off|mati|hapus|kosong|none|-|)$/i.test(String(newVideoRaw).trim())
let newVideo = null
if (newVideoRaw !== null && !videoOff) {
  const v = String(newVideoRaw).trim()
  const isUrl = /^https?:\/\//i.test(v)
  const isLocal = /^\.?\//.test(v)
  if (!isUrl && !isLocal) die('--video harus link (diawali https://), path lokal (diawali ./ atau /), atau "off" untuk mematikan.')
  if (v.includes("'")) die("--video tidak boleh mengandung tanda kutip tunggal (').")
  newVideo = v
}

// ── terapkan di memori dulu, baru ditulis kalau sintaks aman ────────────────
let next = content
if (newName !== null && RE_NAME.test(next)) {
  next = next.replace(RE_NAME, (full, s1, s2, _old, tail) => `global.botname${s1}=${s2}'${newName}'${tail}`)
} else if (newName !== null) {
  die('Baris "global.botname" tidak ditemukan di settings.js — format file sudah berubah, edit manual.')
}
if (newThumb !== null && RE_THUMB.test(next)) {
  next = next.replace(RE_THUMB, (full, s1, s2, _old, tail) => `global.thumbnail${s1}=${s2}'${newThumb}'${tail}`)
} else if (newThumb !== null) {
  die('Baris "global.thumbnail" tidak ditemukan di settings.js — format file sudah berubah, edit manual.')
}
if (newVideoRaw !== null) {
  if (!RE_VIDEO.test(next)) die('Baris "global.thumbnailvid" tidak ditemukan di settings.js — format file sudah berubah, edit manual.')
  if (!RE_GIF.test(next)) die('Baris "global.thumbnailGif" tidak ditemukan di settings.js — format file sudah berubah, edit manual.')
  if (videoOff) {
    next = next.replace(RE_GIF, (full, s1, s2, _old, tail) => `global.thumbnailGif${s1}=${s2}false${tail}`)
  } else {
    next = next.replace(RE_VIDEO, (full, s1, s2, _old, tail) => `global.thumbnailvid${s1}=${s2}'${newVideo}'${tail}`)
    next = next.replace(RE_GIF, (full, s1, s2, _old, tail) => `global.thumbnailGif${s1}=${s2}true${tail}`)
  }
}

if (next === content) {
  log('\nTidak ada perubahan (nilai baru sama dengan yang sekarang).\n')
  process.exit(0)
}

// cek sintaks: settings.js boleh gagal jalan (butuh require lain), tapi minimal harus valid JS
try {
  new vm.Script(next, { filename: 'settings.js' })
} catch (err) {
  die('Hasil edit jadi tidak valid secara sintaks, dibatalkan:\n' + err.message)
}

// ── cadangkan lalu tulis ─────────────────────────────────────────────────
const stamp = new Date().toISOString().replace(/[:.]/g, '-')
const backupDir = path.join(BACKUP_ROOT, stamp)
fs.mkdirSync(backupDir, { recursive: true })
fs.copyFileSync(SETTINGS, path.join(backupDir, 'settings.js'))

fs.writeFileSync(SETTINGS, next)
content = next // sinkronkan supaya current() baca nilai yang baru ditulis, bukan cache lama

const cur = current()
log('\n✅ settings.js diperbarui.')
if (newName !== null) log(`   nama bot  : "${cur.name}"`)
if (newThumb !== null) log(`   thumbnail : "${cur.thumb}"`)
if (newVideoRaw !== null) log(`   video/gif : "${cur.video}"${cur.videoOn ? ' (aktif)' : ' (mati, foto saja)'}`)
log(`\nCadangan sebelum perubahan: .identity-backup/${stamp}/settings.js`)
log('Salah? jalankan: node scripts/set-identity.js --restore')
log('Restart bot supaya nilai baru kepakai.\n')
