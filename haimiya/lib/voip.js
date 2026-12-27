// cr: haimiya md saca
// lib/voip.js — mesin panggilan suara (VoipClient) untuk .playcall. Opsional: dipakai kalau paket Baileys yang terpasang
// menyediakannya. Kalau tidak ada, .playcall otomatis memutar lagu sebagai audio biasa.
// v2: mencoba SEMUA paket yang punya VoipClient (tidak berhenti di yang pertama), mencoba beberapa cara sambung ke socket,
//     dan mencatat daftar method asli tiap VoipClient di .playcall status supaya mudah dicocokkan.
'use strict'

const CANDIDATES = ['@itsliaaa/baileys', 'baileys-caller', '@whiskeysockets/baileys', 'haimiyasync-baileys', 'baileys']
const CONNECT_NAMES = ['connectWithSocket', 'connectSocket', 'attachSocket', 'attach', 'useSocket', 'setSocket', 'bindSocket', 'connect', 'init', 'start']
const state = { tried: [], lastError: '', package: '', how: '', reconnect: '' }

const methodsOf = (C) => {
  const out = new Set()
  let p = C && C.prototype
  while (p && p !== Object.prototype) { Object.getOwnPropertyNames(p).forEach((k) => k !== 'constructor' && out.add(k)); p = Object.getPrototypeOf(p) }
  return [...out]
}

function findAll() {
  state.tried = []
  const hits = []
  for (const name of CANDIDATES) {
    try {
      const mod = require(name)
      const C = mod.VoipClient || (mod.default && mod.default.VoipClient)
      if (typeof C === 'function') { hits.push({ C, name, methods: methodsOf(C) }) }
      else state.tried.push(`${name}: terpasang, tanpa VoipClient`)
    } catch (e) {
      state.tried.push(`${name}: tidak terpasang`)
    }
  }
  return hits
}
const findClass = () => findAll()[0] || null

// coba beberapa cara menyambungkan VoipClient ke socket; berhasil kalau hasilnya punya .call()
async function connectClient(C, sock, methods) {
  const attempts = []
  const ctorArgs = [[], [sock], [{ sock }], [{ socket: sock }]]
  for (const args of ctorArgs) {
    let c
    try { c = new C(...args) } catch (e) { attempts.push(`new(${args.length ? typeof args[0] : ''}): ${e.message}`); continue }
    for (const fn of CONNECT_NAMES) {
      if (typeof c[fn] !== 'function') continue
      if (fn !== 'connectWithSocket' && c[fn].length < 1 && args.length === 0) continue // jangan panggil connect()/init() tanpa socket
      try {
        await c[fn](sock)
        if (typeof c.call === 'function') return { c, how: `${fn}${args.length ? ' + ctor(sock)' : ''}` }
        attempts.push(`${fn}: tersambung tapi tanpa .call()`)
      } catch (e) { attempts.push(`${fn}: ${e.message}`) }
    }
    // konstruktor yang langsung menerima socket
    // hanya dianggap tersambung kalau instance benar-benar menyimpan socket-nya (hindari status aktif palsu)
    if (args.length && typeof c.call === 'function' && Object.values(c).some((v) => v === sock)) return { c, how: 'constructor(sock)' }
  }
  const err = new Error(attempts.length ? attempts.slice(0, 3).join(' | ') : `tidak ada method sambung socket (method: ${methods.slice(0, 12).join(', ') || '-'})`)
  throw err
}

let initing = null
async function init(sock) {
  if (!sock) return !!global.voipClient
  if (global.voipSock === sock && global.voipClient) return true
  if (initing) return initing
  initing = (async () => {
    const hits = findAll()
    if (!hits.length) {
      global.voipClient = null
      state.lastError = 'tidak ada paket yang menyediakan VoipClient'
      return false
    }
    try { await global.voipClient?.disconnect?.() } catch {}
    const errors = []
    for (const hit of hits) {
      try {
        const { c, how } = await connectClient(hit.C, sock, hit.methods)
        global.voipClient = c
        global.voipSock = sock
        state.package = hit.name
        state.how = how
        state.lastError = ''
        state.tried.push(`${hit.name}: VoipClient aktif (${how})`)
        console.log(`[VOIP] mesin panggilan aktif (${hit.name}, ${how})`)
        return true
      } catch (err) {
        errors.push(`${hit.name}: ${err.message}`)
        state.tried.push(`${hit.name}: ada VoipClient, gagal tersambung; method: ${hit.methods.slice(0, 14).join(', ') || '-'}`)
      }
    }
    global.voipClient = null
    state.lastError = errors.join(' || ').slice(0, 300)
    console.log('[VOIP] gagal mengaktifkan mesin panggilan:', state.lastError)
    return false
  })().finally(() => { initing = null })
  return initing
}

// dipanggil kalau .call() bilang "Not connected. Call connect() first." -> coba connect(sock), lalu connect()
async function reconnect(sock) {
  const c = global.voipClient
  const s = sock || global.voipSock || global.sock
  if (!c || typeof c.connect !== 'function') { state.reconnect = 'tanpa method connect'; return { ok: false, why: state.reconnect } }
  const tries = []
  for (const args of [[s], []]) {
    try {
      await Promise.race([c.connect(...args), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 20000))])
      state.reconnect = `connect(${args.length ? 'sock' : ''}) berhasil`
      return { ok: true, how: state.reconnect }
    } catch (e) { tries.push(`connect(${args.length ? 'sock' : ''}): ${e.message}`) }
  }
  state.reconnect = tries.join(' | ').slice(0, 200)
  return { ok: false, why: state.reconnect }
}

const status = () => ({ active: !!(global.voipClient && typeof global.voipClient.call === 'function'), ...state })

module.exports = { init, reconnect, findClass, findAll, status }
