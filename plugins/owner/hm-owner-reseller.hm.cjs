// cr: haimiya md saca
// Plugin Haimiya MD (owner/reseller.js) — dijalankan lewat lib/haimiya-bridge.js
module.exports = require('../../haimiya/lib/haimiya-bridge.js').bridge(require('../../haimiya/lib/haimiya/plugins/owner/reseller.js'), { category: 'owner', name: 'owner-reseller' })
