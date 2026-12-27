// cr: haimiya md saca
// Plugin Haimiya MD (tools/ping.js) — dijalankan lewat lib/haimiya-bridge.js
module.exports = require('../../haimiya/lib/haimiya-bridge.js').bridge(require('../../haimiya/lib/haimiya/plugins/tools/ping.js'), { category: 'tools', name: 'tools-ping' })
