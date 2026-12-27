// cr: haimiya md saca
// Plugin Haimiya MD (game/tebakgame.js) — dijalankan lewat lib/haimiya-bridge.js
module.exports = require('../../haimiya/lib/haimiya-bridge.js').bridge(require('../../haimiya/lib/haimiya/plugins/game/tebakgame.js'), { category: 'game', name: 'game-tebakgame' })
