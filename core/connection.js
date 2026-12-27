// Conexión de WhatsApp: crear socket, reconectar, anti-logout, watchdog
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

let logoutRetries = 0              // anti-logout: 401 se reintenta antes de mover la sesión
let reconnectDelay = 3000          // backoff: 3s -> 6s -> 12s ... máximo 60s, se reinicia al conectar
let starting = false               // evita que dos start() se ejecuten a la vez
let lastOpenAt = Date.now()        // base del watchdog
let connected = false
let awaitingPair = false           // nunca se ha vinculado: el watchdog no debe reiniciar
// Watchdog: si sigue desconectado > 10 minutos sin recuperarse, salir para que el panel reinicie el proceso limpio.
// Vigilar memoria: mediante global.maxMemoryMB (settings.js; 0 = solo registrar advertencia).
setInterval(() => {
  const mb = Math.round(process.memoryUsage().rss / 1048576)
  const cap = Number(global.maxMemoryMB) || 0
  if (cap && mb > cap) { console.error(`[estabilizador] memoria ${mb}MB > límite ${cap}MB — reinicio limpio`); process.exit(1) }
  if (!connected && !awaitingPair && Date.now() - lastOpenAt > 10 * 60 * 1000 && String(global.platform || 'whatsapp') !== 'telegram') {
    console.error('[estabilizador] 10 minutos sin conexión — reinicio limpio'); process.exit(1)
  }
}, 60000).unref()

// ── fetchLatestBaileysVersion con timeout de 8 s (paneles que bloquean GitHub se quedan colgados) ──
async function getWaVersion() {
  try {
    const res = await Promise.race([
      fetchLatestBaileysVersion(),
      new Promise((_, rej) => setTimeout(() => rej(new Error('timeout 8s')), 8000))
    ])
    return res.version
  } catch (err) {
    console.log('[bot] no se pudo obtener la última versión de WA, se usa la versión incluida de Baileys:', err.message)
    return undefined
  }
}

// ── pickBrowser: siempre web (como Deluxe Assistant). La identidad Android hace que el Voice Chat de grupo no se detecte ──
function pickBrowser() {
  return Browsers.ubuntu ? Browsers.ubuntu('Chrome') : ['Ubuntu', 'Chrome', '22.04.4']
}

async function start() {
  if (starting) return
  starting = true
  try { return await startInner() } finally { starting = false }
}

async function startInner() {
  banner.print() // solo se muestra una vez
  let { state, saveCreds } = await useMultiFileAuthState(SESSION)
  // restos de un pairing fallido (aún sin vincular) provocan login 401, así que se limpian primero
  if (!state.creds.registered && !state.creds.account) {
    if (state.creds.me) {
      fs.rmSync(SESSION, { recursive: true, force: true })
      ;({ state, saveCreds } = await useMultiFileAuthState(SESSION))
    }
    awaitingPair = true
    await getPairingNumber()
  }
  const version = await getWaVersion()

  // makeCacheableSignalKeyStore: signal key en caché de memoria → más estable, reduce I/O al descifrar mensajes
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
    syncFullHistory: false,        // arranque más rápido, menos RAM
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
  let dead = false // true cuando este socket se desconecta

  sock.ev.on('connection.update', ({ connection, lastDisconnect }) => {
    if (connection === 'open') {
      console.log('[bot] conectado como', sock.user?.id)
      connected = true; awaitingPair = false; lastOpenAt = Date.now(); reconnectDelay = 3000; logoutRetries = 0
      resetPair()
      try { const c = require('../lib/claimowner').newCode(); console.log(`[bot] Código de reclamo de owner: ${c} (30 minutos) — envíalo al bot por chat privado: .claimowner ${c}`) } catch {}
      require('../lib/autojoin').run(sock).catch((e) => console.error('[autojoin]', e && e.message))
    }
    if (connection === 'close') {
      connected = false
      dead = true
      const code = lastDisconnect?.error?.output?.statusCode
      // descartar completamente el socket viejo para que sus listeners y timers no se acumulen en cada reconexión
      try { sock.ev.removeAllListeners() } catch {}
      try { sock.end(undefined) } catch {}
      if (code === DisconnectReason.loggedOut && logoutRetries < 3) {
        logoutRetries++
        reconnectDelay = 10000 * logoutRetries
        console.log(`[anti-logout] se recibió 401, sesión conservada. Intento ${logoutRetries}/3`)
      } else if (code === DisconnectReason.loggedOut) {
        const backup = `${SESSION}.logout-${Date.now()}`
        try { fs.renameSync(SESSION, backup) } catch {}
        console.log(`[bot] logout permanente, sesión anterior guardada en ${backup}. Vinculando de nuevo…`)
        logoutRetries = 0
        clearPairNumber() // pedir número de nuevo después del logout
        reconnectDelay = 3000
      } else if (code === DisconnectReason.connectionReplaced) {
        console.error('[bot] sesión usada por otro dispositivo/proceso (440) — esperando 30 segundos para reintentar')
        reconnectDelay = 30000
      } else if (code === DisconnectReason.restartRequired) {
        reconnectDelay = 500 // normal después del pairing, reconectar de inmediato
      } else {
        reconnectDelay = Math.min(60000, Math.round(reconnectDelay * 1.7))
      }
      resetPair()
      console.log(`[bot] desconectado (código ${code ?? '?'}), reconectando en ${(reconnectDelay / 1000).toFixed(1)}s`)
      setTimeout(() => start().catch((e) => console.error('[bot] fallo al iniciar:', e && e.message)), reconnectDelay)
    }
  })

  listen(sock)

  // Se llama después de instalar los listeners. Un socket ya muerto no se usa para pedir código otra vez.
  if (!sock.authState.creds.registered) {
    await requestPairing({
      requestPairingCode: (...args) => dead ? new Promise(() => {}) : sock.requestPairingCode(...args)
    })
  }
}

export { start }
