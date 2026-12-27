// cr: haimiya md saca
// Plugin Haimiya MD (economy/bank.js) — dijalankan lewat lib/haimiya-bridge.js
module.exports = require('../../haimiya/lib/haimiya-bridge.js').bridge(require('../../haimiya/lib/haimiya/plugins/economy/bank.js'), { category: 'rpg', name: 'economy-bank' })
