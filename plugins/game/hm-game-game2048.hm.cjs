// cr: haimiya md saca
// Plugin Haimiya MD (game/game2048.js) — dijalankan lewat lib/haimiya-bridge.js
module.exports = require('../../haimiya/lib/haimiya-bridge.js').bridge(require('../../haimiya/lib/haimiya/plugins/game/game2048.js'), { category: 'game', name: 'game-game2048' })
