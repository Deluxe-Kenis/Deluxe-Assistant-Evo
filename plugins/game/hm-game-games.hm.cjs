// cr: haimiya md saca
// Plugin Haimiya MD (game/games.js) — dijalankan lewat lib/haimiya-bridge.js
module.exports = require('../../haimiya/lib/haimiya-bridge.js').bridge(require('../../haimiya/lib/haimiya/plugins/game/games.js'), { category: 'game', name: 'game-games' })
