// Mode tampilan bot — port dari Haimiya MD (lib/uimode.js) + mode BUTTON.
//   rich   : menu = kartu HTML neon (lib/neonmenu.js) + balasan perintah otomatis jadi kartu HTML (lib/uirich.js)
//   button : menu & semua balasan perintah = pesan bertombol interaktif (lib/uibutton.js)
//   text   : menu teks + balasan teks biasa
// rich/text dipegang engine kartu (lib/rich-rvo/uimode.cjs); button disimpan di config 'uiButton'. Semua langsung aktif tanpa restart.
// Urutan: pilihan lewat .uimode (tersimpan) -> global.uiMode di settings.js -> 'rich'.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const engine = require('./rich-rvo/uimode.cjs')
const ub = require('./uibutton')

const BUTTON = new Set(['button', 'buttons', 'tombol', 'btn', 'interactive'])
const DEFAULT = new Set(['default', 'reze', 'baru', 'clean', 'bawaan'])
// 'default' = menu bawaan Haimiya (lib/rezemenu.js). Hanya mengganti tampilan MENU; mode balasan (rich/text) tidak disentuh.
// Memilih rich / button / text mematikannya, supaya menu rich / tombol / teks muncul seperti semula.
const off = (v) => ['false', '0', 'off'].includes(String(v).toLowerCase())
const isDefault = () => !ub.enabled() && !off(require('./config').get('rezeMenu'))
const normalize = (v) => DEFAULT.has(String(v || '').trim().toLowerCase()) ? 'default' : BUTTON.has(String(v || '').trim().toLowerCase()) ? 'button' : (engine.normalize(v) || '')
const get = () => ub.enabled() ? 'button' : engine.get()
const isRich = () => !ub.enabled() && engine.isRich()
function set(v) {
  const m = normalize(v)
  if (!m) return null
  require('./config').set('rezeMenu', m === 'default')
  if (m === 'default') { ub.set(false); return 'default' }
  if (m === 'button') { ub.set(true); engine.set('text'); return 'button' }
  ub.set(false)
  return engine.set(v)
}

const _exports = { get, set, isRich, isDefault, normalize }

export default _exports
export { _exports as 'module.exports' }
