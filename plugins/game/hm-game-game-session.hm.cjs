// cr: haimiya md saca
// Plugin Haimiya MD (game/game-session.js) — dijalankan lewat lib/haimiya-bridge.js
module.exports = require('../../haimiya/lib/haimiya-bridge.js').bridge(require('../../haimiya/lib/haimiya/plugins/game/game-session.js'), { category: 'game', name: 'game-game-session' })
