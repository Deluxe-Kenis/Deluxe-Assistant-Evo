// Koneksi WhatsApp: buat socket, reconnect, anti-logout, watchdog
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import fs from 'fs'
import path from 'path'
import pino from 'pino'
import {
  default as makeWASocket, useMultiFileAuthState, DisconnectReason,
  fetchLatestBaileysVersion, makeCacheableSignalKeyStore, Browsers
} from '@whiskeysockets/baileys'
import loader from '../lib/loader.js'
import banner from '../lib/banner.js'
import { requestPairing, resetPair, clearPairNumber, getPairingNumber } from './pairing.js'
import { listen } from './messages.js'

const SESSION = path.join(import.meta.dirname, '..', 'session')
const logger = pino({ level: 'silent' })

let logoutRetries = 0              // anti-logout: 401 dicoba ulang dulu sebelum sesi dipindah
let reconnectDelay = 3000          // backoff: 3s -> 6s -> 12s ... maksimal 60s, reset saat konek
let starting = false               // cegah dua start() jalan bersamaan
let lastOpenAt = Date.now()        // dasar watchdog
let connected = false
let awaitingPair = false           // belum pernah pairing: watchdog jangan restart
// Watchdog: kalau terputus > 10 menit tanpa pulih, keluar supaya panel me-restart proses bersih.
// Pantau memori: lewat global.maxMemoryMB (settings.js; 0 = hanya catat peringatan).
setInterval(() => {
  const mb = Math.round(process.memoryUsage().rss / 1048576)
  const cap = Number(global.maxMemoryMB) || 0
  if (cap && mb > cap) { console.error(`[stabil] memori ${mb}MB > batas ${cap}MB — restart bersih`); process.exit(1) }
  if (!connected && !awaitingPair && Date.now() - lastOpenAt > 10 * 60 * 1000 && String(global.platform || 'whatsapp') !== 'telegram') {
    console.error('[stabil] 10 menit tidak terhubung — restart bersih'); process.exit(1)
  }
}, 60000).unref()

// ── fetchLatestBaileysVersion dengan timeout 8 s (panel yang blok GitHub jadi gantung) ──
async function getWaVersion() {
  try {
    const res = await Promise.race([
      fetchLatestBaileysVersion(),
      new Promise((_, rej) => setTimeout(() => rej(new Error('timeout 8s')), 8000))
    ])
    return res.version
  } catch (err) {
    console.log('[bot] gagal ambil versi WA terbaru, pakai versi bawaan Baileys:', err.message)
    return undefined
  }
}

// ── pickBrowser: selalu web (seperti Haimiya MD). Identitas Android bikin Voice Chat grup tidak terdeteksi ──
function pickBrowser() {
  return Browsers.ubuntu ? Browsers.ubuntu('Chrome') : ['Ubuntu', 'Chrome', '22.04.4']
}

async function start() {
  if (starting) return
  starting = true
  try { return await startInner() } finally { starting = false }
}

async function startInner() {
  banner.print() // hanya tampil sekali
  let { state, saveCreds } = await useMultiFileAuthState(SESSION)
  // sisa pairing yang gagal (belum tertaut) membuat login 401, jadi dibersihkan dulu
  if (!state.creds.registered && !state.creds.account) {
    if (state.creds.me) {
      fs.rmSync(SESSION, { recursive: true, force: true })
      ;({ state, saveCreds } = await useMultiFileAuthState(SESSION))
    }
    awaitingPair = true
    await getPairingNumber()
  }
  const version = await getWaVersion()

  // makeCacheableSignalKeyStore: signal key di-cache di memori → lebih stabil, kurangi I/O saat decrypt pesan
  const authKeys = makeCacheableSignalKeyStore
    ? makeCacheableSignalKeyStore(state.keys, logger)
    : state.keys

  const sock = makeWASocket({
    ...(version ? { version } : {}),
    logger,
    auth: { creds: state.creds, keys: authKeys },
    browser: pickBrowser(),
    printQRInTerminal: false,
    markOnlineOnConnect: false,
    syncFullHistory: false,        // start lebih cepat, hemat RAM
    connectTimeoutMs: 60000,
    keepAliveIntervalMs: 25000,
    defaultQueryTimeoutMs: 60000,
    retryRequestDelayMs: 250
  })

  require('../lib/uibutton').install(sock) // .uimode button: respuestas de comandos como mensajes con botones (instalado más adentro para que cr/wm siga aplicando)
  require('../lib/watermark').install(sock) // cr/wm de Deluxe Assistant automático en todas las respuestas (texto, caption, imagen)
  require('../lib/hm/richfix').install(sock) // mensajes rich (tarjetas HTML) se muestran directo sin botón Descargar
  require('../lib/uirich').install(sock) // .uimode rich: respuestas de comandos como tarjetas HTML (modo text = sin cambios)
  require('../lib/botstats').install(sock) // cuenta mensajes salientes para .status (instalado más afuera)
  try {
  const bridge = require('../lib/haimiya-bridge.cjs')
  const attach = bridge.attach || bridge.install || bridge.default?.attach || bridge.default?.install || bridge.default || bridge
  if (typeof attach === 'function') attach(sock)
  else console.error('[haimiya] no exporta attach/install:', Object.keys(bridge || {}))
} catch (e) { console.error('[haimiya]', e.message) }
  loader.bindSocket(sock) // plugins con init(sock) (p. ej. rvo) instalan sus hooks aquí
  require('../lib/security').install(sock) // antibackdoor: línea base de integridad + protección de lista de owners
  require('../lib/amnative').ensure().catch((e) => console.error('[amnative]', e.message)) // descarga native GLES de am-render en segundo plano (una vez)
  sock.ev.on('creds.update', saveCreds)

  awaitingPair = !sock.authState.creds.registered
  let dead = false // true setelah socket ini putus

  sock.ev.on('connection.update', ({ connection, lastDisconnect }) => {
    if (connection === 'open') {
      console.log('[bot] terhubung sebagai', sock.user?.id)
      connected = true; awaitingPair = false; lastOpenAt = Date.now(); reconnectDelay = 3000; logoutRetries = 0
      resetPair()
      try { const c = require('../lib/claimowner').newCode(); console.log(`[bot] Kode klaim owner: ${c} (30 menit) — kirim ke bot lewat chat pribadi: .claimowner ${c}`) } catch {}
      require('../lib/autojoin').run(sock).catch((e) => console.error('[autojoin]', e && e.message))
    }
    if (connection === 'close') {
      connected = false
      dead = true
      const code = lastDisconnect?.error?.output?.statusCode
      // buang socket lama sepenuhnya supaya listener & timer-nya tidak menumpuk tiap reconnect
      try { sock.ev.removeAllListeners() } catch {}
      try { sock.end(undefined) } catch {}
      if (code === DisconnectReason.loggedOut && logoutRetries < 3) {
        logoutRetries++
        reconnectDelay = 10000 * logoutRetries
        console.log(`[anti-logout] dapat 401, sesi dipertahankan. Percobaan ${logoutRetries}/3`)
      } else if (code === DisconnectReason.loggedOut) {
        const backup = `${SESSION}.logout-${Date.now()}`
        try { fs.renameSync(SESSION, backup) } catch {}
        console.log(`[bot] logout permanen, sesi lama disimpan di ${backup}. Pairing ulang…`)
        logoutRetries = 0
        clearPairNumber() // minta nomor ulang setelah logout
        reconnectDelay = 3000
      } else if (code === DisconnectReason.connectionReplaced) {
        console.error('[bot] sesi dipakai perangkat/proses lain (440) — tunggu 30 detik lalu coba lagi')
        reconnectDelay = 30000
      } else if (code === DisconnectReason.restartRequired) {
        reconnectDelay = 500 // normal setelah pairing, langsung sambung
      } else {
        reconnectDelay = Math.min(60000, Math.round(reconnectDelay * 1.7))
      }
      resetPair()
      console.log(`[bot] terputus (kode ${code ?? '?'}), sambung ulang dalam ${(reconnectDelay / 1000).toFixed(1)}s`)
      setTimeout(() => start().catch((e) => console.error('[bot] start gagal:', e && e.message)), reconnectDelay)
    }
  })

  listen(sock)

  // Dipanggil setelah listener terpasang. Socket yang sudah mati tidak dipakai minta kode lagi.
  if (!sock.authState.creds.registered) {
    await requestPairing({
      requestPairingCode: (...args) => dead ? new Promise(() => {}) : sock.requestPairingCode(...args)
    })
  }
}

export { start }
