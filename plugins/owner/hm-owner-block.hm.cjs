// cr: haimiya md saca
// Plugin Haimiya MD (owner/block.js) — dijalankan lewat lib/haimiya-bridge.js
module.exports = require('../../haimiya/lib/haimiya-bridge.js').bridge(require('../../haimiya/lib/haimiya/plugins/owner/block.js'), { category: 'owner', name: 'owner-block' })
