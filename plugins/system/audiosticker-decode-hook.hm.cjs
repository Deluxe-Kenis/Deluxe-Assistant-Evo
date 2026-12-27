// cr: haimiya md saca
// Hook: aktifkan pembacaan stiker audio masuk (lib/asdecode.js). Tanpa perintah; dipasang sekali saat bot dihidupkan.
let ok = false
try { ok = require('../../haimiya/lib/asdecode.js').install() } catch (e) { console.log('[ASDECODE] gagal dipasang:', e.message) }

module.exports = {
  name: 'audiosticker-decode-hook',
  hook: true,
  init: async () => { if (!ok) { try { ok = require('../../haimiya/lib/asdecode.js').install() } catch {} } },
  passive: async () => false
}
