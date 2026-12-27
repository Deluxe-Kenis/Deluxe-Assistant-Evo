// cr: haimiya md saca
// Plugin Haimiya MD (channel/swch.js) — dijalankan lewat lib/haimiya-bridge.js
module.exports = require('../../haimiya/lib/haimiya-bridge.js').bridge(require('../../haimiya/lib/haimiya/plugins/channel/swch.js'), { category: 'channel', name: 'channel-swch' })
