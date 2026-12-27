// Manajer case.js lewat chat (owner):
//   .addcase [kategori]  (reply kode / file .js, atau tulis kode setelah perintah)
//   .delcase <perintah>
//   .getcase <perintah>
//   .listcase
// Kode case harus berbentuk:  case 'nama': case 'alias': { ... break }
// Case baru disisipkan tepat sebelum `default:` di case.js.
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import checkSyntax from '../../lib/syntax.js'
import loader from '../../lib/loader.js'

const CASE_FILE = path.join(__dirname, '..', '..', 'case.js')
const TRASH_DIR = path.join(__dirname, '..', '..', 'database', 'trash')
const MAX_BYTES = 100 * 1024
const BOUNDARY = /^ {4}(case\s|default\s*:|\/\/\s*=====)/ // awal blok berikutnya (indent 4 spasi)

const labelsOf = (line) => [...line.matchAll(/case\s+(['"])(.*?)\1\s*:/g)].map((x) => x[2].toLowerCase())
const backup = () => {
  fs.mkdirSync(TRASH_DIR, { recursive: true })
  const f = path.join(TRASH_DIR, `case-${Date.now()}.js`)
  fs.copyFileSync(CASE_FILE, f)
  return path.basename(f)
}

// -> { start, end, labels } (end eksklusif) untuk blok yang memuat `name`
function findBlock(lines, name) {
  const n = name.toLowerCase()
  let start = lines.findIndex((l) => /^ {4}case\s/.test(l) && labelsOf(l).includes(n))
  if (start < 0) return null
  while (start > 0 && /^ {4}case\s+(['"]).*?\1\s*:\s*$/.test(lines[start - 1])) start-- // label bertumpuk
  let end = start + 1
  while (end < lines.length && !(BOUNDARY.test(lines[end]) && !/^ {4}case\s+(['"]).*?\1\s*:\s*$/.test(lines[end - 1]))) end++
  while (end > start + 1 && lines[end - 1].trim() === '') end--
  // header kategori yang tinggal sendirian ikut dihapus
  const isHdr = (l) => /^ {4}\/\/\s*=====/.test(l || '')
  if (start > 0 && isHdr(lines[start - 1]) && (end >= lines.length || BOUNDARY.test(lines[end]) && (isHdr(lines[end]) || /^ {4}default/.test(lines[end])))) start--
  const labels = []
  for (let i = start; i < end; i++) if (/^ {4}case\s/.test(lines[i])) labels.push(...labelsOf(lines[i]))
  return { start, end, labels: [...new Set(labels)] }
}

async function readCode(m, rawBody) {
  const q = m.quoted
  if (q) {
    const doc = q.message?.documentMessage || q.message?.documentWithCaptionMessage?.message?.documentMessage
    if (doc) return (await q.download()).toString('utf8')
    if (q.text) return q.text
  }
  return rawBody
}

const reloadSoon = async () => { try { await loader.reloadAll() } catch (e) { console.error('[casemgr] reload:', e.message) } }

export default {
  name: 'addcase',
  alias: ['delcase', 'getcase', 'listcase'],
  category: 'owner',
  owner: true,
  platform: 'whatsapp',
  desc: 'Kelola case.js lewat chat (addcase, delcase, getcase, listcase)',

  async run({ m, command, args, reply, prefix }) {
    const src = fs.readFileSync(CASE_FILE, 'utf8')
    const eol = src.includes('\r\n') ? '\r\n' : '\n'
    const lines = src.split(/\r?\n/)

    if (command === 'listcase') {
      const items = loader.getEntries().filter((e) => e.source === 'case')
      if (!items.length) return reply('Belum ada case.')
      const by = {}
      for (const e of items) (by[e.category] = by[e.category] || []).push([e.cmd, ...e.alias].join('/'))
      return reply(`*DAFTAR CASE* (${items.length})\n\n` + Object.keys(by).map((c) => `*${c}*\n${by[c].join(', ')}`).join('\n\n'))
    }

    if (command === 'getcase') {
      if (!args[0]) return reply(`Contoh: ${prefix}getcase say`)
      const b = findBlock(lines, args[0])
      if (!b) return reply(`Case "${args[0]}" tidak ditemukan. Cek ${prefix}listcase`)
      return reply(lines.slice(b.start, b.end).join('\n'))
    }

    if (command === 'delcase') {
      if (!args[0]) return reply(`Contoh: ${prefix}delcase say`)
      const b = findBlock(lines, args[0])
      if (!b) return reply(`Case "${args[0]}" tidak ditemukan. Cek ${prefix}listcase`)
      const next = lines.slice(0, b.start).concat(lines.slice(b.end))
      // rapikan baris kosong ganda
      const out = next.join(eol).replace(/(\r?\n){3,}/g, eol + eol)
      const err = checkSyntax(out)
      if (err) return reply('❌ Gagal hapus, hasilnya syntax error (case.js tidak diubah):\n' + err)
      const bk = backup()
      fs.writeFileSync(CASE_FILE, out)
      await reloadSoon()
      return reply(`🗑️ Case dihapus: ${b.labels.join(', ')}\nCadangan: database/trash/${bk}`)
    }

    // ---------- addcase ----------
    const raw = m.text.replace(/^\S+[ \t]*/, '')
    let code = String(await readCode(m, raw).catch((e) => { throw new Error('Gagal membaca file: ' + e.message) }) || '')
    code = code.replace(/^```(?:js|javascript)?\s*\n?/i, '').replace(/\n?```\s*$/, '').replace(/\r\n/g, '\n')

    // kata pertama tanpa "case" = kategori opsional
    let category = ''
    const first = code.trimStart().match(/^([\w-]+)[ \t]*\n/)
    if (first && first[1] !== 'case' && first[1] !== 'default') { category = first[1].toLowerCase(); code = code.trimStart().slice(first[0].length) }
    code = code.replace(/^\s*\n/, '').trimEnd()

    if (!code) return reply(`Contoh:\n${prefix}addcase tools\ncase 'halo': {\n  await reply('Halo!')\n  break\n}`)
    if (Buffer.byteLength(code) > MAX_BYTES) return reply('Kode terlalu besar (maks 100 KB).')
    if (!/^\s*case\s+(['"]).+?\1\s*:/.test(code)) return reply("Kode harus diawali  case 'nama': { ... }")
    if (/^\s*default\s*:/m.test(code)) return reply('Jangan sertakan `default:` — case.js sudah punya.')

    const newLabels = [...code.matchAll(/^\s*case\s+(['"])(.*?)\1\s*:/gm)].map((x) => x[2].toLowerCase())
    const existing = new Set(lines.flatMap((l) => (/^ {4}case\s/.test(l) ? labelsOf(l) : [])))
    const dup = newLabels.filter((l) => existing.has(l))
    if (dup.length) return reply(`❌ Sudah ada di case.js: ${dup.join(', ')}\nHapus dulu dengan ${prefix}delcase ${dup[0]}`)
    const shadow = newLabels.filter((l) => loader.findPlugin(l))
    // indent 4 spasi kalau belum
    const pad = /^ {4}/.test(code) ? '' : '    '
    const body = code.split('\n').map((l) => (l.trim() ? pad + l : l)).join('\n')
    const block = (category ? `    // ===== CATEGORY: ${category} =====\n` : '') + body

    const di = lines.map((l, i) => (/^ {4}default\s*:/.test(l) ? i : -1)).filter((i) => i >= 0).pop()
    if (di === undefined) return reply('Tidak menemukan `default:` di case.js, tidak bisa menyisipkan.')
    const out = lines.slice(0, di).concat(block.split('\n'), [''], lines.slice(di)).join(eol)
    const err = checkSyntax(out)
    if (err) return reply('❌ Syntax error, case.js tidak diubah:\n' + err)

    const bk = backup()
    fs.writeFileSync(CASE_FILE, out)
    await reloadSoon()
    return reply(`✅ Case ditambahkan: ${newLabels.join(', ')}${category ? ` (kategori ${category})` : ''}${shadow.length ? `\n⚠️ Ada plugin bernama sama (${shadow.join(', ')}); plugin diutamakan daripada case.` : ''}\nCadangan: database/trash/${bk}`)
  }
}
