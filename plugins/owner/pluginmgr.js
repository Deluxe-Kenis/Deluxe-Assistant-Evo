import { pathToFileURL } from 'node:url'
// Manajer plugin lewat chat (owner):
//   .addplugin <kategori/nama>   (reply kode / file .js, atau tulis kode setelah nama)
//   .delplugin <kategori/nama | perintah>
//   .getplugin <kategori/nama | perintah>   -> kirim file .js
//   .listplugin [kategori]
// Alias: addfitur, delfitur, getfitur, listfitur
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import vm from 'vm'
import loader from '../../lib/loader.js'

const PLUGIN_DIR = path.join(__dirname, '..')
const TRASH_DIR = path.join(__dirname, '..', '..', 'database', 'trash')
const MAX_BYTES = 300 * 1024
const DEFAULT_CATEGORY = 'tools'
const PROTECTED = new Set(['owner/pluginmgr.js']) // jangan hapus manajer ini lewat chat

const SEG = /^[A-Za-z0-9][A-Za-z0-9_-]*$/

function walk(dir, base = dir) {
  let out = []
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, f.name)
    if (f.isDirectory()) out = out.concat(walk(full, base))
    else if (f.name.endsWith('.js')) out.push(path.relative(base, full).split(path.sep).join('/'))
  }
  return out.sort()
}

// "kategori/nama" | "nama" | "nama.js" -> path relatif valid atau null
function toRel(input, fallbackCategory) {
  const parts = String(input || '').trim().replace(/\\/g, '/').replace(/\.js$/i, '').split('/').filter(Boolean)
  if (!parts.length || parts.length > 2) return null
  if (!parts.every((p) => SEG.test(p))) return null
  if (parts.length === 1 && fallbackCategory) parts.unshift(fallbackCategory)
  return parts.join('/') + '.js'
}

// cari file plugin: nama file persis -> (kategori/nama) -> perintah di dalam plugin
function findFile(input) {
  const files = walk(PLUGIN_DIR)
  const q = String(input || '').trim().replace(/\\/g, '/').replace(/\.js$/i, '').toLowerCase()
  if (!q) return null
  const exact = files.find((f) => f.replace(/\.js$/, '').toLowerCase() === q)
  if (exact) return exact
  const byBase = files.filter((f) => !path.basename(f).startsWith('_') && path.basename(f, '.js').toLowerCase() === q)
  if (byBase.length === 1) return byBase[0]
  if (byBase.length > 1) return { ambiguous: byBase }
  const re = new RegExp(`['"\`]${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}['"\`]`, 'i')
  const byCmd = files.filter((f) => {
    if (path.basename(f).startsWith('_')) return false
    try { return re.test(fs.readFileSync(path.join(PLUGIN_DIR, f), 'utf8').slice(0, 4000)) } catch { return false }
  })
  if (byCmd.length === 1) return byCmd[0]
  if (byCmd.length > 1) return { ambiguous: byCmd }
  return null
}

import syntaxError from '../../lib/syntax.js'

async function readCode(m, rawBody) {
  const q = m.quoted
  if (q) {
    const doc = q.message?.documentMessage || q.message?.documentWithCaptionMessage?.message?.documentMessage
    if (doc) return (await q.download()).toString('utf8')
    if (q.text) return q.text
  }
  return rawBody
}

const ADD = ['addplugin', 'addfitur']
const DEL = ['delplugin', 'delfitur']
const GET = ['getplugin', 'getfitur']
const LIST = ['listplugin', 'listfitur', 'plugins']

export default {
  name: 'addplugin',
  alias: [...ADD.slice(1), ...DEL, ...GET, ...LIST],
  category: 'owner',
  owner: true,
  platform: 'whatsapp',
  desc: 'Kelola plugin lewat chat (addplugin, delplugin, getplugin, listplugin)',

  async run({ sock, m, command, args, reply, prefix }) {
    // ---------- LIST ----------
    if (LIST.includes(command)) {
      const files = walk(PLUGIN_DIR).filter((f) => !path.basename(f).startsWith('_'))
      const filter = (args[0] || '').toLowerCase()
      const shown = filter ? files.filter((f) => f.toLowerCase().startsWith(filter + '/')) : files
      if (!shown.length) return reply(filter ? `Tidak ada plugin di kategori "${filter}".` : 'Belum ada plugin.')
      const groups = {}
      for (const f of shown) { const [c, ...r] = f.split('/'); const k = r.length ? c : 'other'; (groups[k] = groups[k] || []).push(path.basename(f, '.js')) }
      const body = Object.keys(groups).sort().map((c) => `*${c}* (${groups[c].length})\n${groups[c].join(', ')}`).join('\n\n')
      return reply(`*DAFTAR PLUGIN* (${shown.length})\n\n${body}`)
    }

    // ---------- ADD ----------
    if (ADD.includes(command)) {
      // ambil body mentah supaya baris baru pada kode tidak hilang
      const raw = m.text.replace(/^\S+\s*/, '')
      const nameArg = args[0]
      if (!nameArg) return reply(`Contoh:\n${prefix}${command} tools/halo  (reply kode / file .js)\n${prefix}${command} halo  (kategori default: ${DEFAULT_CATEGORY})`)
      const rel = toRel(nameArg, DEFAULT_CATEGORY)
      if (!rel) return reply('Nama tidak valid. Pakai huruf/angka/_/- saja, format: kategori/nama')
      if (path.basename(rel).startsWith('_')) return reply('Nama file tidak boleh berawalan "_" (tidak akan diload).')

      let body = raw.slice(raw.indexOf(nameArg) + nameArg.length).replace(/^[ \t]*\r?\n?/, '')
      let code
      try { code = await readCode(m, body) } catch (e) { return reply('Gagal membaca file: ' + e.message) }
      code = String(code || '').replace(/^```(?:js|javascript)?\s*\n?/i, '').replace(/\n?```\s*$/, '').trim()
      if (!code) return reply('Kode kosong. Reply pesan berisi kode / file .js, atau tulis kodenya setelah nama.')
      if (Buffer.byteLength(code) > MAX_BYTES) return reply('Kode terlalu besar (maks 300 KB).')
      const err = syntaxError(code)
      if (err) return reply('❌ Syntax error, plugin tidak disimpan:\n' + err)

      const target = path.join(PLUGIN_DIR, rel)
      if (!target.startsWith(PLUGIN_DIR + path.sep)) return reply('Path tidak valid.')
      const existed = fs.existsSync(target)
      const old = existed ? fs.readFileSync(target) : null
      fs.mkdirSync(path.dirname(target), { recursive: true })
      fs.writeFileSync(target, code + '\n')

      // validasi: harus export { name, run }
      let meta
      try {
        meta = (await import(pathToFileURL(target).href + '?cek=' + Date.now())).default
        if (!meta || !meta.name || typeof meta.run !== 'function') throw new Error('plugin harus meng-export object dengan name dan run()')
      } catch (e) {
        if (old) fs.writeFileSync(target, old); else fs.rmSync(target, { force: true })
        return reply('❌ Plugin ditolak, dikembalikan seperti semula:\n' + e.message)
      }
      await loader.load()
      const cmd = String(meta.name).toLowerCase()
      const active = loader.findPlugin(cmd) === meta || !!loader.findPlugin(cmd)
      return reply(`✅ Plugin ${existed ? 'diperbarui' : 'ditambahkan'}: *${rel}*\nPerintah: ${prefix}${cmd}${active ? '' : '\n⚠️ Nama perintah bentrok dengan plugin lain, cek .listplugin'}`)
    }

    // ---------- DEL / GET: butuh target ----------
    const target = args[0]
    if (!target) return reply(`Contoh: ${prefix}${command} tools/halo  atau  ${prefix}${command} halo`)
    const found = findFile(target)
    if (!found) return reply(`Plugin "${target}" tidak ditemukan. Cek ${prefix}listplugin`)
    if (typeof found === 'object') return reply(`Nama "${target}" ambigu, pilih salah satu:\n${found.ambiguous.map((f) => '• ' + f.replace(/\.js$/, '')).join('\n')}`)
    const full = path.join(PLUGIN_DIR, found)

    if (GET.includes(command)) {
      const buf = fs.readFileSync(full)
      await sock.sendMessage(m.chat, { document: buf, mimetype: 'application/javascript', fileName: path.basename(found) }, { quoted: m.msg })
      return
    }

    // DEL
    if (path.basename(found) === 'index.js') return reply(`*${found}* berisi semua plugin satu kategori. Hapus bagian perintahnya langsung di file itu.`)
    if (PROTECTED.has(found)) return reply('Plugin ini dilindungi (manajer plugin) dan tidak bisa dihapus lewat chat.')
    fs.mkdirSync(TRASH_DIR, { recursive: true })
    const trash = path.join(TRASH_DIR, `${found.replace(/\//g, '__').replace(/\.js$/, '')}-${Date.now()}.js`)
    fs.copyFileSync(full, trash)
    fs.rmSync(full, { force: true })
    await loader.load()
    return reply(`🗑️ Plugin dihapus: *${found}*\nSalinan cadangan: database/trash/${path.basename(trash)}`)
  }
}
