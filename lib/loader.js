import { createRequire } from 'node:module'
// Loader plugin + parser case.js (untuk menu otomatis) + hot reload
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import { pathToFileURL } from 'node:url'

const PLUGIN_DIR = path.join(__dirname, '..', 'plugins')
const CASE_FILE = path.join(__dirname, '..', 'case.js')

let pluginMap = new Map()
let entries = []
let boundSock = null

function walk(dir) {
  let out = []
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, f.name)
    if (f.isDirectory()) out = out.concat(walk(full))
    else if (f.name.endsWith('.js') && !f.name.startsWith('_')) out.push(full)
  }
  return out
}

// Baca case.js sebagai teks -> daftar command untuk menu.
//   // ===== CATEGORY: tools =====   -> kategori untuk case di bawahnya
//   case 'a': case 'b': {  // owner   -> 'a' command utama, 'b' alias, tag owner
function parseCases() {
  let src = ''
  try { src = fs.readFileSync(CASE_FILE, 'utf8') } catch { return [] }
  const out = []
  let category = 'case'
  let pending = null
  const flush = () => {
    if (!pending) return
    const [cmd, ...alias] = pending.names
    out.push({ cmd, alias, category: pending.category, owner: pending.owner, group: pending.group, source: 'case' })
    pending = null
  }
  for (const raw of src.split(/\r?\n/)) {
    const line = raw.trim()
    const cat = line.match(/^\/\/.*CATEGORY:\s*([\w-]+)/i)
    if (cat) { flush(); category = cat[1].toLowerCase(); continue }
    if (line.startsWith('case ')) {
      const names = [...line.matchAll(/case\s+(['"])(.*?)\1\s*:/g)].map((m) => m[2].toLowerCase())
      if (!names.length) { flush(); continue }
      if (!pending) pending = { names: [], category, owner: false, group: false }
      pending.names.push(...names)
      const tag = line.match(/\/\/\s*(.*)$/)
      if (tag) {
        if (/\bowner\b/i.test(tag[1])) pending.owner = true
        if (/\bgroup\b/i.test(tag[1])) pending.group = true
      }
    } else {
      flush()
    }
  }
  flush()
  return out
}

const importFresh = (file) => import(pathToFileURL(file).href + '?v=' + fs.statSync(file).mtimeMs + '-' + (++stamp))
let stamp = 0
let caseHandler = null
let fileMap = new Map()
let queue = Promise.resolve()

// antre supaya dua reload tidak saling menimpa
function load() { return (queue = queue.then(doLoad, doLoad)) }

async function doLoad() {
  await reloadCase()
  const nextMap = new Map()
  const nextFiles = new Map()
  const list = []
  // satu file boleh export satu plugin, atau array berisi banyak plugin
  const found = []
  for (const file of walk(PLUGIN_DIR)) {
    try {
      const mod = await importFresh(file)
      for (const p of [].concat(mod.default)) { found.push([file, p]); if (p) nextFiles.set(p, file) }
    } catch (e) {
      console.error('[plugin] gagal load', path.relative(PLUGIN_DIR, file), '-', e.message)
    }
  }
  for (const [file, p] of found) {
    try {
      if (!p || !p.name || typeof p.run !== 'function') {
        console.warn('[plugin] dilewati (butuh name + run):', path.relative(PLUGIN_DIR, file))
        continue
      }
      const dir = path.basename(path.dirname(file))
      p.category = String(p.category || (dir === 'plugins' ? 'other' : dir)).toLowerCase()
      // Format plugin Haimiya MD: `command: [...]` (+ `multi: true` & `hidden: [...]` untuk paket kit)
      const hm = Array.isArray(p.command)
      const hmCmds = hm ? [...new Set(p.command.map((n) => String(n).toLowerCase()))] : []
      const hiddenSet = new Set(Array.isArray(p.hidden) ? p.hidden.map((n) => String(n).toLowerCase()) : [])
      const names = hm
        ? (p.multi ? hmCmds : [...new Set([String(p.name).toLowerCase(), ...hmCmds])])
        : [p.name, ...(p.alias || [])].map((n) => String(n).toLowerCase())
      // nama utama bentrok -> plugin dilewati; alias yang bentrok -> alias itu saja yang dibuang
      if (nextMap.has(names[0])) { console.warn('[plugin] bentrok perintah', names[0], '-', path.relative(PLUGIN_DIR, file), '(dilewati)'); continue }
      for (let i = names.length - 1; i > 0; i--) if (nextMap.has(names[i])) { console.warn('[plugin] alias', names[i], 'bentrok - dibuang dari', path.relative(PLUGIN_DIR, file)); names.splice(i, 1) }
      for (const n of names) nextMap.set(n, p)
      const base = { category: p.category, owner: !!p.owner, group: !!p.group, hidden: p.hidden === true, platform: p.platform, source: 'plugin' }
      if (hm && p.multi) {
        for (const n of names) {
          if (hiddenSet.has(n)) continue
          list.push({ ...base, cmd: n, alias: [], desc: (p.descs && p.descs[n]) || p.desc || '' })
        }
      } else {
        list.push({ ...base, cmd: names[0], alias: names.slice(1).filter((n) => !hiddenSet.has(n)), desc: p.desc || '' })
      }
    } catch (e) {
      console.error('[plugin] gagal load', path.relative(PLUGIN_DIR, file), '-', e.message)
    }
  }
  pluginMap = nextMap
  fileMap = nextFiles
  entries = list.concat(parseCases())
  initPlugins()
}

// Plugin boleh punya init(sock): dipanggil tiap socket baru & setelah plugin di-reload.
// init harus idempotent (aman dipanggil berulang untuk socket yang sama).
function initPlugins() {
  if (!boundSock) return
  for (const p of new Set(pluginMap.values())) {
    if (typeof p.init !== 'function') continue
    if (p.platform && ![].concat(p.platform).includes(boundSock.platform || 'whatsapp')) continue
    try { p.init(boundSock) } catch (e) { console.error('[plugin:init]', p.name, e.message) }
  }
}

function bindSocket(sock) {
  boundSock = sock
  global.mainSock = sock
  initPlugins()
}

async function reloadCase() {
  try { caseHandler = (await importFresh(CASE_FILE)).default } catch (e) { console.error('[case] gagal load -', e.message) }
  entries = entries.filter((e) => e.source !== 'case').concat(parseCases())
}

function reloadAll() { return load() }

function fileOf(p) { return fileMap.get(p) || null }
function findPlugin(cmd) { return pluginMap.get(String(cmd).toLowerCase()) }
function getCase() { return caseHandler }
// Fitur dari haimiya/plugins (lewat jembatan) ikut dihitung dan tampil di menu utama
function bridgeEntries() {
  try {
    const { map } = createRequire(import.meta.url)('./haimiya-bridge.cjs').load()
    const taken = new Set(pluginMap.keys())
    for (const e of entries) for (const n of [e.cmd, ...(e.alias || [])]) taken.add(n)
    const byPlugin = new Map()
    for (const [cmd, p] of map) {
      if (taken.has(cmd)) continue // perintah sama sudah ditangani menu utama
      if (!byPlugin.has(p)) byPlugin.set(p, [])
      byPlugin.get(p).push(cmd)
    }
    const out = []
    for (const [p, cmds] of byPlugin) {
      const base = { category: String(p.category || 'other').toLowerCase(), owner: !!p.owner, group: !!p.group, hidden: p.hidden === true, platform: 'whatsapp', desc: p.desc || '', source: 'haimiya' }
      if (p.multi) for (const cmd of cmds) out.push({ ...base, cmd, alias: [] })
      else out.push({ ...base, cmd: cmds[0], alias: cmds.slice(1) })
    }
    return out
  } catch (e) { console.error('[haimiya:menu]', e.message); return [] }
}

function getEntries() { return entries.concat(bridgeEntries()) }

// Hot reload: simpan file -> langsung aktif tanpa restart.
function watch() {
  let t = null
  const debounced = (fn) => () => { clearTimeout(t); t = setTimeout(async () => { try { await fn(); console.log('[reload] ok') } catch (e) { console.error('[reload]', e.message) } }, 300) }
  try {
    fs.watch(PLUGIN_DIR, { recursive: true }, debounced(load))
    fs.watch(CASE_FILE, debounced(reloadCase))
  } catch (e) {
    console.warn('[reload] hot reload tidak aktif:', e.message, '- pakai .reload atau restart')
  }
}

export default { load, reloadAll, findPlugin, getCase, getEntries, fileOf, watch, bindSocket }
