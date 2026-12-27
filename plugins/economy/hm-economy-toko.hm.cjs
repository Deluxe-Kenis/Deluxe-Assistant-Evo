// cr: haimiya md saca
// Plugin Haimiya MD (economy/toko.js) — dijalankan lewat lib/haimiya-bridge.js
module.exports = require('../../haimiya/lib/haimiya-bridge.js').bridge(require('../../haimiya/lib/haimiya/plugins/economy/toko.js'), { category: 'rpg', name: 'economy-toko' })
