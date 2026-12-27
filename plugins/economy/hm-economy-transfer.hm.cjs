// cr: haimiya md saca
// Plugin Haimiya MD (economy/transfer.js) — dijalankan lewat lib/haimiya-bridge.js
module.exports = require('../../haimiya/lib/haimiya-bridge.js').bridge(require('../../haimiya/lib/haimiya/plugins/economy/transfer.js'), { category: 'rpg', name: 'economy-transfer' })
