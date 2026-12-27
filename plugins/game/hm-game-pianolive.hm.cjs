// cr: haimiya md saca
// Plugin Haimiya MD (game/pianolive.js) — dijalankan lewat lib/haimiya-bridge.js
module.exports = require('../../haimiya/lib/haimiya-bridge.js').bridge(require('../../haimiya/lib/haimiya/plugins/game/pianolive.js'), { category: 'game', name: 'game-pianolive' })
