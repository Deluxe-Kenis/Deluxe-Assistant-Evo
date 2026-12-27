#!/usr/bin/env node
// cr: haimiya md saca
// =====================================================================
//  scripts/rename-all.js — ganti nama bot di SELURUH isi script (bukan cuma settings.js)
//
//  Pemakaian (jalankan di folder bot, lewat terminal / console panel):
//    node scripts/rename-all.js "Haimiya MD" "Luna Bot"            -> CEK DULU (tidak ada file yang berubah)
//    node scripts/rename-all.js "Haimiya MD" "Luna Bot" --apply    -> terapkan
//    node scripts/rename-all.js --restore                          -> batalkan penerapan terakhir
//
//  Opsi:
//    --short Luna     juga ganti kata "Haimiya" yang berdiri sendiri (teks tampilan). Harus 1 kata, tanpa spasi.
//    --credit         ikut ganti baris komentar kredit ("// cr: ...") — default DILEWATI
//    --help           tampilkan bantuan
//
//  Yang dijaga otomatis:
//    • Semua variasi tulisan ikut diganti: Haimiya MD / HAIMIYA MD / haimiya md / HaimiyaMD / haimiya_md / haimiya-md
//    • File yang diubah dicadangkan dulu ke .rename-backup/<waktu>/  (bisa dipulihkan dengan --restore)
//    • Hasil edit diperiksa sintaksnya: kalau jadi error, file itu TIDAK diubah
//    • lib/autojoin.js dilewati (dikunci oleh lib/integrity.js — kalau berubah bot berhenti)
//    • Nama file/folder TIDAK diubah, jadi require()/import tidak akan putus
//    • .env, package-lock.json, session, database, media, node_modules tidak disentuh
// =====================================================================
'use strict'

const fs = require('fs')
const path = require('path')
const vm = require('vm')

const ROOT = path.join(__dirname, '..')
const BACKUP_ROOT = path.join(ROOT, '.rename-backup')

const SKIP_DIRS = new Set(['node_modules', '.git', '.rename-backup', 'tmp', 'temp', 'session', 'sessions', 'auth', 'database', 'logs', 'media', 'assets', 'store', 'bin', 'data'])
const TEXT_EXT = new Set(['.js', '.cjs', '.mjs', '.json', '.html', '.css'])
const SKIP_FILES = new Set(['package-lock.json', 'creds.json', '.env', 'rename-all.js'])
const SKIP_PATHS = new Set(['lib/autojoin.js', 'lib/integrity.js']) // dikunci integrity.js
const MAX_BYTES = 5 * 1024 * 1024

// ── argumen ────────────────────────────────────────────────────────────────
const argv = process.argv.slice(2)
const flag = (n) => argv.includes(n)
const opt = (n) => {
  const i = argv.findIndex((a) => a === n || a.startsWith(n + '='))
  if (i < 0) return null
  if (argv[i].includes('=')) return argv[i].split('=').slice(1).join('=')
  return argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : null
}
const positional = []
for (let i = 0; i < argv.length; i++) {
  const a = argv[i]
  if (a === '--short') { i++; continue }
  if (a.startsWith('--')) continue
  positional.push(a)
}

const log = (...a) => console.log(...a)
const die = (msg) => { console.error('\n❌ ' + msg + '\n'); process.exit(1) }

function help() {
  log(fs.readFileSync(__filename, 'utf8').split('\n').slice(2, 25).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'))
}

// ── restore ────────────────────────────────────────────────────────────────
function restore() {
  if (!fs.existsSync(BACKUP_ROOT)) die('Belum ada cadangan (.rename-backup tidak ada).')
  const dirs = fs.readdirSync(BACKUP_ROOT).filter((d) => fs.statSync(path.join(BACKUP_ROOT, d)).isDirectory()).sort()
  if (!dirs.length) die('Belum ada cadangan.')
  const last = dirs[dirs.length - 1]
  const base = path.join(BACKUP_ROOT, last)
  let n = 0
  const walk = (d) => {
    for (const f of fs.readdirSync(d)) {
      const full = path.join(d, f)
      if (fs.statSync(full).isDirectory()) { walk(full); continue }
      if (f === '_manifest.json' && d === base) continue
      const rel = path.relative(base, full)
      fs.copyFileSync(full, path.join(ROOT, rel))
      n++
    }
  }
  walk(base)
  fs.rmSync(base, { recursive: true, force: true })
  log(`\n✅ ${n} file dikembalikan dari cadangan ${last}. Restart bot.\n`)
}

// ── pencarian & penggantian ────────────────────────────────────────────────
const slug = (s, sep) => String(s).trim().toLowerCase().replace(/[^a-z0-9]+/g, sep).replace(new RegExp(`^${sep}+|${sep}+$`, 'g'), '')

function buildPairs(from, to) {
  const pairs = new Map()
  const add = (a, b) => { if (a && a !== b && !pairs.has(a)) pairs.set(a, b) }
  add(from, to)
  add(from.toUpperCase(), to.toUpperCase())
  add(from.toLowerCase(), to.toLowerCase())
  if (/\s/.test(from)) add(from.replace(/\s+/g, ''), to.replace(/\s+/g, ''))
  add(slug(from, '_'), slug(to, '_'))
  add(slug(from, '-'), slug(to, '-'))
  // yang terpanjang dulu supaya tidak saling menimpa
  return [...pairs.entries()].sort((a, b) => b[0].length - a[0].length)
}

const isCreditLine = (line) => /^\s*(\/\/|\/\*|\*|#)\s*cr\s*:/i.test(line)

function transform(text, pairs, shortTo, withCredit) {
  let count = 0
  const lines = text.split('\n')
  for (let i = 0; i < lines.length; i++) {
    let line = lines[i]
    if (!withCredit && isCreditLine(line)) continue
    for (const [a, b] of pairs) {
      if (!line.includes(a)) continue
      const parts = line.split(a)
      count += parts.length - 1
      line = parts.join(b)
    }
    if (shortTo) {
      line = line.replace(/(?<![A-Za-z0-9_\-./])Haimiya(?![A-Za-z0-9_\-])(?!\.[A-Za-z_])/g, () => { count++; return shortTo })
    }
    lines[i] = line
  }
  return { out: lines.join('\n'), count }
}

function syntaxOk(file, text) {
  if (!/\.(js|cjs)$/.test(file)) return true
  try { new vm.Script(text.replace(/^#!.*/, ''), { filename: file }); return true } catch { return false }
}
function jsonOk(file, text) {
  if (!/\.json$/.test(file)) return true
  try { JSON.parse(text); return true } catch { return false }
}

function* walk(dir) {
  for (const f of fs.readdirSync(dir)) {
    const full = path.join(dir, f)
    let st
    try { st = fs.lstatSync(full) } catch { continue }
    if (st.isSymbolicLink()) continue
    if (st.isDirectory()) {
      if (SKIP_DIRS.has(f)) continue
      yield* walk(full)
    } else if (st.isFile()) {
      if (SKIP_FILES.has(f)) continue
      if (!TEXT_EXT.has(path.extname(f).toLowerCase())) continue
      if (st.size > MAX_BYTES) continue
      yield full
    }
  }
}

// ── main ───────────────────────────────────────────────────────────────────
function main() {
  if (flag('--help') || flag('-h')) return help()
  if (flag('--restore')) return restore()

  const [from, to] = positional
  if (!from || !to) {
    help()
    die('Isi nama lama dan nama baru. Contoh: node scripts/rename-all.js "Haimiya MD" "Luna Bot"')
  }
  if (/["'`\\$\r\n]/.test(to) || to.length > 40) die('Nama baru tidak boleh mengandung tanda kutip, backtick, backslash, $ atau baris baru, dan maksimal 40 karakter.')
  if (from === to) die('Nama lama dan baru sama.')

  const shortTo = opt('--short')
  if (shortTo && (!/^[A-Za-z0-9]+$/.test(shortTo) || shortTo.length > 20)) die('--short harus 1 kata (huruf/angka), maksimal 20 karakter. Contoh: --short Luna')
  const withCredit = flag('--credit')
  const apply = flag('--apply')

  const pairs = buildPairs(from, to)
  log(`\n${apply ? '✍️  MENERAPKAN' : '🔎 CEK DULU (belum mengubah apa pun)'} — ganti nama di seluruh script`)
  log('Variasi yang diganti:')
  for (const [a, b] of pairs) log(`  "${a}"  →  "${b}"`)
  if (shortTo) log(`  kata tunggal "Haimiya"  →  "${shortTo}"`)
  log(`Baris komentar kredit: ${withCredit ? 'IKUT diganti' : 'dilewati'}\n`)

  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const backupDir = path.join(BACKUP_ROOT, stamp)

  let scanned = 0, touched = 0, total = 0, skippedSyntax = []
  const rows = []

  for (const file of walk(ROOT)) {
    const rel = path.relative(ROOT, file).split(path.sep).join('/')
    if (SKIP_PATHS.has(rel)) continue
    scanned++
    let text
    try { text = fs.readFileSync(file, 'utf8') } catch { continue }
    const { out, count } = transform(text, pairs, shortTo, withCredit)
    if (!count) continue

    // jangan pernah merusak file yang tadinya sehat
    if ((syntaxOk(file, text) && !syntaxOk(file, out)) || (jsonOk(file, text) && !jsonOk(file, out))) {
      skippedSyntax.push(rel)
      continue
    }
    touched++
    total += count
    rows.push([count, rel])

    if (apply) {
      const dest = path.join(backupDir, rel)
      fs.mkdirSync(path.dirname(dest), { recursive: true })
      fs.copyFileSync(file, dest)
      fs.writeFileSync(file, out)
    }
  }

  rows.sort((a, b) => b[0] - a[0])
  log(`File diperiksa : ${scanned}`)
  log(`File terdampak : ${touched}`)
  log(`Total diganti  : ${total} tempat`)
  if (rows.length) {
    log('\nTerbanyak:')
    for (const [c, r] of rows.slice(0, 10)) log(`  ${String(c).padStart(5)}  ${r}`)
  }
  if (skippedSyntax.length) {
    log(`\n⚠️  ${skippedSyntax.length} file DILEWATI karena hasil editnya bikin error sintaks (tidak diubah):`)
    skippedSyntax.slice(0, 10).forEach((r) => log('   ' + r))
  }

  if (apply) {
    fs.writeFileSync(path.join(backupDir, '_manifest.json'), JSON.stringify({ from, to, shortTo, withCredit, files: touched, total }, null, 2))
    log(`\n✅ Selesai. Cadangan: .rename-backup/${stamp}/`)
    log('   Salah / mau batalkan?  node scripts/rename-all.js --restore')
    log('   Lalu RESTART bot.\n')
  } else {
    log('\nSudah sesuai? Terapkan dengan menambah  --apply  di akhir perintah.\n')
  }
}

try { main() } catch (e) { die(e && e.stack ? e.stack : String(e)) }
