// cr: haimiya md saca
// Plugin Haimiya MD (game/ludo.js) — dijalankan lewat lib/haimiya-bridge.js
module.exports = require('../../haimiya/lib/haimiya-bridge.js').bridge(require('../../haimiya/lib/haimiya/plugins/game/ludo.js'), { category: 'game', name: 'game-ludo' })
