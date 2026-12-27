/**
 * =============================================================
 *  NAME       : Catbox Lengkap (Upload + Input)
 *  SITE       : https://catbox.moe/ + https://litterbox.catbox.moe/
 *  DESC       : Upload file permanen (file lokal / buffer /
 *               base64 / teks input), upload dari URL input,
 *               upload sementara 1-72 jam, hapus file, dan
 *               album: buat / ubah / tambah / kurangi / hapus.
 *               Anonim bisa; userhash opsional buat file yang
 *               mau dikelola (hapus/album) dari akunmu sendiri.
 *               Hasil URL file final langsung di result.
 *  FORMAT     : Node.js CommonJS (axios), hasil JSON
 *               { status, creator, result } hasil langsung.
 *
 *  CARA PAKAI:
 *    npm i axios
 *    node catbox.js                              -> bantuan
 *    node catbox.js info
 *    node catbox.js upload ./foto.png
 *    node catbox.js upload ./foto.png --userhash=XXXXXX
 *    node catbox.js url https://contoh.com/foto.jpg
 *    node catbox.js teks catatan.txt halo dunia
 *    node catbox.js sementara ./foto.png 24h
 *    node catbox.js hapus --userhash=XXXXXX abc123.png def456.jpg
 *    node catbox.js album-buat --judul=Albumku abc123.png def456.jpg
 *    node catbox.js album-ubah --userhash=XXXXXX --short=abc123 --judul=Baru --desc=Isi abc123.png
 *    node catbox.js album-tambah --userhash=XXXXXX --short=abc123 ghi789.png
 *    node catbox.js album-kurangi --userhash=XXXXXX --short=abc123 ghi789.png
 *    node catbox.js album-hapus --userhash=XXXXXX --short=abc123
 *
 *  IMPORT KE BOT/API:
 *    const catbox = require('./catbox')
 *    const data = await catbox.upload('./foto.png')
 *    const data2 = await catbox.uploadUrl('https://contoh.com/foto.jpg')
 *    const data3 = await catbox.uploadTeks('catatan.txt', 'halo dunia')
 *    const data4 = await catbox.sementara({ buffer, namaFile: 'foto.png' }, '24h')
 *
 *  by Rizky Muhammad Yusuf
 *  Channel WhatsApp: https://whatsapp.com/channel/0029VbA2xY3J93wZz0soFG2m
 *  Request scrape: https://sharecodeku.vercel.app/req-code
 * =============================================================
 */

const fs = require('fs')
const path = require('path')
const axios = require('axios')

const API = 'https://catbox.moe/user/api.php'
const API_SEMENTARA = 'https://litterbox.catbox.moe/resources/internals/api.php'
const CREATOR = 'Rizky Muhammad Yusuf'
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'
const MAKS_PERMANEN = 200 * 1024 * 1024
const MAKS_SEMENTARA = 1024 * 1024 * 1024
const WAKTU_SEMENTARA = ['1h', '12h', '24h', '72h']

const ok = (result) => ({ status: true, creator: CREATOR, result })
const gagal = (pesan) => ({ status: false, creator: CREATOR, result: pesan })

function info() {
  return ok({
    layanan: 'Upload file permanen + sementara, upload dari URL, hapus file, album',
    perintah: [
      'upload <path file> [--userhash=...]',
      'url <url file publik> [--userhash=...]',
      'teks <nama.txt> <isi teks...>',
      'sementara <path file> [1h|12h|24h|72h]',
      'hapus --userhash=... <nama file...>',
      'album-buat --judul=... [--desc=...] [--userhash=...] <nama file...>',
      'album-ubah --userhash=... --short=... --judul=... --desc=... <nama file...>',
      'album-tambah --userhash=... --short=... <nama file...>',
      'album-kurangi --userhash=... --short=... <nama file...>',
      'album-hapus --userhash=... --short=...',
    ],
    batas: {
      permanen: 'maks 200MB per file (batas layanan)',
      sementara: 'maks 1GB per file, kedaluwarsa 1h/12h/24h/72h (batas layanan)',
      album: 'maks 500 file per album (batas layanan)',
    },
    catatan: [
      'Upload anonim bisa tanpa userhash, tapi file anonim tidak bisa dihapus.',
      'Album anonim tidak bisa diubah/dihapus; pakai userhash akunmu sendiri kalau mau kelola album.',
      'userhash itu rahasia akunmu: jangan dibagikan, jangan taruh di kode publik.',
      'Hanya upload file milikmu / yang kamu berhak sebarkan; hormati ketentuan layanan.',
    ],
  })
}

// Nama file di layanan cuma nama dasarnya (abc123.png), bukan URL/path.
function daftarNamaFile(files) {
  const mentah = Array.isArray(files) ? files : String(files || '').split(/[\s,]+/)
  const nama = mentah
    .map((f) => String(f || '').trim().split('/').pop().split('?')[0])
    .filter(Boolean)
  if (!nama.length) throw new Error('Isi nama file-nya, mis. abc123.png (boleh beberapa, pisah spasi).')
  for (const n of nama) {
    if (!/^[\w][\w.-]*$/.test(n)) throw new Error('Nama file tidak valid: ' + n)
  }
  return [...new Set(nama)]
}

function cekShort(short) {
  const s = String(short || '').trim()
  if (!/^[A-Za-z0-9]{6}$/.test(s)) {
    throw new Error('Isi short album 6 karakter dari URL album, mis. short=abc123.')
  }
  return s
}

function cekUserhash(userhash, wajib) {
  const u = String(userhash || '').trim()
  if (!u && wajib) throw new Error('Perintah ini wajib userhash akunmu sendiri, mis. --userhash=XXXXXX.')
  return u || null
}

function cekUrl(url) {
  const u = String(url || '').trim()
  let parsed
  try { parsed = new URL(u) } catch (_) { parsed = null }
  if (!parsed || !/^https?:$/.test(parsed.protocol)) {
    throw new Error('Isi URL file publik http/https, mis. url=https://contoh.com/foto.jpg.')
  }
  return u
}

// Input fleksibel: path lokal, {buffer, namaFile}, {base64, namaFile}, {teks, namaFile}
function jadiBuffer(input) {
  if (Buffer.isBuffer(input)) return { buffer: input, namaFile: 'file.bin' }
  if (typeof input === 'string') {
    if (!fs.existsSync(input)) throw new Error('File tidak ketemu: ' + input)
    return { buffer: fs.readFileSync(input), namaFile: path.basename(input) }
  }
  if (input && typeof input === 'object') {
    const namaFile = path.basename(String(input.namaFile || 'file.bin')) || 'file.bin'
    if (Buffer.isBuffer(input.buffer)) return { buffer: input.buffer, namaFile }
    if (input.base64) {
      const mentah = String(input.base64)
      const isi = mentah.includes(',') && /^data:/i.test(mentah) ? mentah.split(',')[1] : mentah
      return { buffer: Buffer.from(isi, 'base64'), namaFile }
    }
    if (input.teks !== undefined) return { buffer: Buffer.from(String(input.teks), 'utf8'), namaFile }
    if (input.path) return jadiBuffer(String(input.path))
  }
  throw new Error('Isi input file: path lokal, {buffer, namaFile}, {base64, namaFile}, atau {teks, namaFile}.')
}

async function kirimForm(urlApi, fields, file) {
  const form = new FormData()
  for (const [kunci, nilai] of Object.entries(fields)) {
    if (nilai !== null && nilai !== undefined && nilai !== '') form.append(kunci, String(nilai))
  }
  if (file) form.append('fileToUpload', new Blob([file.buffer]), file.namaFile)
  let res
  try {
    res = await axios.post(urlApi, form, {
      headers: { 'User-Agent': UA },
      timeout: 120000,
      maxBodyLength: Infinity,
      maxContentLength: Infinity,
      validateStatus: () => true,
      responseType: 'text',
      transformResponse: [(d) => d],
    })
  } catch (e) {
    throw new Error('Gagal menghubungi server upload: ' + e.message + '. Coba lagi sebentar lagi.')
  }
  let teks = String(res.data || '').trim()
  if (teks.startsWith('<')) {
    const judul = /<title>([^<]+)<\/title>/i.exec(teks)
    teks = judul ? judul[1].trim() : 'halaman error server'
  }
  if (res.status !== 200) {
    throw new Error('Server upload membalas HTTP ' + res.status + (teks ? ': ' + teks.slice(0, 200) : '') + '. Upload bisa lagi dijeda servernya; coba lagi nanti atau pakai userhash akunmu sendiri.')
  }
  if (!teks) throw new Error('Server upload membalas kosong. Coba lagi sebentar lagi.')
  return teks
}

function hasilUrl(teks, ekstra) {
  if (!/^https?:\/\//i.test(teks)) throw new Error('Upload ditolak server: ' + teks.slice(0, 300))
  return ok({ url: teks, namaFile: teks.split('/').pop(), ...ekstra })
}

async function upload(input, opsi = {}) {
  try {
    const file = jadiBuffer(input)
    if (!file.buffer.length) return gagal('File kosong, tidak bisa diupload.')
    if (file.buffer.length > MAKS_PERMANEN) return gagal('File terlalu besar buat upload permanen (maks 200MB). Pakai sementara buat file lebih besar.')
    const teks = await kirimForm(API, { reqtype: 'fileupload', userhash: cekUserhash(opsi.userhash) }, file)
    return hasilUrl(teks, { ukuran: file.buffer.length, permanen: true, anonim: !opsi.userhash })
  } catch (e) { return gagal(e.message) }
}

async function uploadUrl(url, opsi = {}) {
  try {
    const teks = await kirimForm(API, { reqtype: 'urlupload', userhash: cekUserhash(opsi.userhash), url: cekUrl(url) })
    return hasilUrl(teks, { sumber: String(url).trim(), permanen: true, anonim: !opsi.userhash })
  } catch (e) { return gagal(e.message) }
}

async function uploadTeks(namaFile, teks, opsi = {}) {
  const nama = path.basename(String(namaFile || 'catatan.txt')) || 'catatan.txt'
  return upload({ teks: String(teks ?? ''), namaFile: nama }, opsi)
}

async function sementara(input, waktu = '24h') {
  try {
    const w = String(waktu || '24h').trim().toLowerCase()
    if (!WAKTU_SEMENTARA.includes(w)) return gagal('Waktu sementara harus salah satu: 1h, 12h, 24h, 72h.')
    let file
    if (typeof input === 'string' && /^https?:\/\//i.test(input.trim())) {
      // Layanan sementara tidak punya upload-URL, jadi unduh dulu (maks 100MB di sini).
      const res = await axios.get(cekUrl(input), {
        headers: { 'User-Agent': UA }, timeout: 60000, responseType: 'arraybuffer',
        maxContentLength: 100 * 1024 * 1024, validateStatus: () => true,
      }).catch((e) => { throw new Error('Gagal mengunduh URL input: ' + e.message) })
      if (res.status !== 200) return gagal('URL input membalas HTTP ' + res.status + ', tidak bisa diupload sementara.')
      let namaDariUrl = decodeURIComponent(new URL(input).pathname.split('/').pop() || 'file.bin')
      if (!/\.[A-Za-z0-9]{2,5}$/.test(namaDariUrl)) {
        const tipe = String(res.headers['content-type'] || '').split(';')[0].trim()
        const ext = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif', 'video/mp4': '.mp4', 'audio/mpeg': '.mp3', 'text/plain': '.txt' }[tipe] || '.bin'
        namaDariUrl += ext
      }
      file = { buffer: Buffer.from(res.data), namaFile: namaDariUrl }
    } else {
      file = jadiBuffer(input)
    }
    if (!file.buffer.length) return gagal('File kosong, tidak bisa diupload.')
    if (file.buffer.length > MAKS_SEMENTARA) return gagal('File terlalu besar buat upload sementara (maks 1GB).')
    const teks = await kirimForm(API_SEMENTARA, { reqtype: 'fileupload', time: w }, file)
    return hasilUrl(teks, { ukuran: file.buffer.length, permanen: false, kedaluwarsa: w })
  } catch (e) { return gagal(e.message) }
}

async function hapus(files, opsi = {}) {
  try {
    const nama = daftarNamaFile(files)
    const teks = await kirimForm(API, {
      reqtype: 'deletefiles', userhash: cekUserhash(opsi.userhash, true), files: nama.join(' '),
    })
    return ok({ dihapus: nama, pesanServer: teks })
  } catch (e) { return gagal(e.message) }
}

async function albumBuat(opsi = {}) {
  try {
    const judul = String(opsi.judul || opsi.title || '').trim()
    if (!judul) return gagal('Isi judul album, mis. --judul=Albumku.')
    const nama = daftarNamaFile(opsi.files)
    const teks = await kirimForm(API, {
      reqtype: 'createalbum', userhash: cekUserhash(opsi.userhash),
      title: judul, desc: String(opsi.desc || ''), files: nama.join(' '),
    })
    return hasilUrl(teks, { judul, files: nama, anonim: !opsi.userhash })
  } catch (e) { return gagal(e.message) }
}

async function albumUbah(opsi = {}) {
  try {
    // editalbum menimpa semua field: yang kosong dianggap "" oleh server.
    const nama = daftarNamaFile(opsi.files)
    const teks = await kirimForm(API, {
      reqtype: 'editalbum', userhash: cekUserhash(opsi.userhash, true), short: cekShort(opsi.short),
      title: String(opsi.judul || opsi.title || ''), desc: String(opsi.desc || ''), files: nama.join(' '),
    })
    return ok({ short: cekShort(opsi.short), files: nama, pesanServer: teks })
  } catch (e) { return gagal(e.message) }
}

async function albumTambah(opsi = {}) {
  try {
    const nama = daftarNamaFile(opsi.files)
    const teks = await kirimForm(API, {
      reqtype: 'addtoalbum', userhash: cekUserhash(opsi.userhash, true),
      short: cekShort(opsi.short), files: nama.join(' '),
    })
    return ok({ short: cekShort(opsi.short), ditambah: nama, pesanServer: teks })
  } catch (e) { return gagal(e.message) }
}

async function albumKurangi(opsi = {}) {
  try {
    const nama = daftarNamaFile(opsi.files)
    const teks = await kirimForm(API, {
      reqtype: 'removefromalbum', userhash: cekUserhash(opsi.userhash, true),
      short: cekShort(opsi.short), files: nama.join(' '),
    })
    return ok({ short: cekShort(opsi.short), dikurangi: nama, pesanServer: teks })
  } catch (e) { return gagal(e.message) }
}

async function albumHapus(opsi = {}) {
  try {
    const teks = await kirimForm(API, {
      reqtype: 'deletealbum', userhash: cekUserhash(opsi.userhash, true), short: cekShort(opsi.short),
    })
    return ok({ short: cekShort(opsi.short), pesanServer: teks })
  } catch (e) { return gagal(e.message) }
}

module.exports = {
  info, upload, uploadUrl, uploadTeks, sementara,
  hapus, albumBuat, albumUbah, albumTambah, albumKurangi, albumHapus,
}

if (require.main === module) {
  const argv = process.argv.slice(2)
  const perintah = (argv[0] || 'bantuan').toLowerCase()
  const opsi = {}
  const sisa = []
  for (const arg of argv.slice(1)) {
    const cocok = /^--([\w-]+)=(.*)$/.exec(arg)
    if (cocok) opsi[cocok[1]] = cocok[2]
    else sisa.push(arg)
  }
  const jalan = async () => {
    switch (perintah) {
      case 'info': return info()
      case 'upload': return upload(sisa[0], opsi)
      case 'url': return uploadUrl(sisa[0], opsi)
      case 'teks': return uploadTeks(sisa[0], sisa.slice(1).join(' '), opsi)
      case 'sementara': return sementara(sisa[0], sisa[1] || opsi.waktu || '24h')
      case 'hapus': return hapus(sisa, opsi)
      case 'album-buat': return albumBuat({ ...opsi, files: sisa })
      case 'album-ubah': return albumUbah({ ...opsi, files: sisa })
      case 'album-tambah': return albumTambah({ ...opsi, files: sisa })
      case 'album-kurangi': return albumKurangi({ ...opsi, files: sisa })
      case 'album-hapus': return albumHapus(opsi)
      default: return info()
    }
  }
  jalan()
    .then((hasil) => {
      console.log(JSON.stringify(hasil, null, 2))
      if (!hasil.status) process.exitCode = 1
    })
    .catch((e) => {
      console.log(JSON.stringify(gagal(e.message), null, 2))
      process.exitCode = 1
    })
}
