import './lib/egl.js'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import { execSync } from 'node:child_process'

// Auto-update desde GitHub al iniciar
try {
  if (require('fs').existsSync('.git')) {
    console.log('[git] Verificando actualizaciones...')
    execSync('git pull origin main', { stdio: 'inherit' })
  }
} catch (e) {
  console.log('[git] No se pudo actualizar automáticamente:', e.message)
}

import './settings.js'
import loader from './lib/loader.js'
import handler from './handler.js'
import { start } from './core/connection.js'
// penjaga link saluran Dev di menu (salinan sidik jari ke-2; harus sama dengan lib/devchannel.js)
try { require('./lib/devchannel').verify('dd3e97a31ac317f96b49c6d400885292393d0a4146fd101c5cc13f2e30e05737') } catch (e) { console.error('[integritas]', e.message); process.exit(1) }
try { require('./lib/autojoin-lock').check() } catch (e) { console.error(e.message); process.exit(1) }
try { require('./lib/rzplus').init() } catch (e) { console.error('[rzplus] gagal dimuat:', e.message) }

// ── STABILITAS ────────────────────────────────────────────────────────────
// Error di mana pun (promise lupa di-catch, listener, plugin) hanya dicatat — bot tidak mati.
process.on('unhandledRejection', (e) => { console.error('[stabil] unhandledRejection:', e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e); try { require('./lib/errorlog').log('unhandledRejection', e) } catch {} })
process.on('uncaughtException', (e) => { console.error('[stabil] uncaughtException:', e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e); try { require('./lib/errorlog').log('uncaughtException', e) } catch {} })
process.on('warning', (w) => { if (w.name !== 'DeprecationWarning') console.warn('[stabil] warning:', w.message) })

// Platform: whatsapp (default) | telegram | both  — settings.js: global.platform, atau env PLATFORM
const mode = String(process.env.PLATFORM || global.platform || 'whatsapp').toLowerCase()
await loader.load()
loader.watch()
if (mode !== 'telegram') start().catch((e) => { console.error(e); process.exit(1) })
if (mode === 'telegram' || mode === 'both') {
  require('./lib/telegram').run(handler).catch((e) => { console.error('[telegram]', e); if (mode === 'telegram') process.exit(1) })
}
