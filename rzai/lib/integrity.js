// =====================================================================
//  lib/integrity.js — penjaga auto join: memastikan lib/autojoin.js tidak diubah
//
//  Memakai SHA-256 (line ending dinormalkan, jadi aman dari CRLF Windows/git).
//  Kalau tidak cocok -> bot berhenti dengan pesan jelas.
//
//  Catatan jujur: ini pagar, bukan brankas. JavaScript yang dibagikan terbuka tetap bisa diedit orang yang
//  mau repot menghapus pengecekan ini. Untuk perlindungan lebih kuat, obfuscate file (mis. javascript-obfuscator).
//
//  Developer: Yae Miko
// =====================================================================
'use strict'

const fs = require('fs')
const path = require('path')
const crypto = require('crypto')

const TARGET = path.join(__dirname, 'autojoin.js')
const EXPECTED = 'da63d2b21458c53c9ae4e5bc6d7e06a49c72a0364cfb6d2092a9989bb3260aea'

const hashOf = () => crypto.createHash('sha256').update(fs.readFileSync(TARGET, 'utf8').replace(/\r\n?/g, '\n')).digest('hex')

function check() {
  let ok = false
  try {
    ok = hashOf() === EXPECTED
  } catch {}
  if (!ok) {
    console.log('\n[LOCK] lib/autojoin.js telah diubah / hilang.woi lu ngapain ubah anj goblok bet dah tolol anj mau rename semuanya lu yah bangsat,gak akan hw biarin kontol lu,msikin,bikin bot sendiri minimal kontol')
    console.log('[LOCK] Pulihkan file aslinya lalu jalankan ulang bot.\n')
    process.exit(1)
  }
  return true
}

if (require.main === module) {
  if (process.argv.includes('--update')) {
    const self = fs.readFileSync(__filename, 'utf8').replace(/const EXPECTED = '[0-9a-f_A-Z]+'/, `const EXPECTED = '${hashOf()}'`)
    fs.writeFileSync(__filename, self)
    console.log('hash autojoin diperbarui:', hashOf())
  } else console.log(hashOf() === EXPECTED ? 'autojoin utuh' : 'autojoin BERUBAH')
}

module.exports = { check, hashOf }
