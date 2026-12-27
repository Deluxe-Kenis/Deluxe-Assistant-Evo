// cr: haimiya md saca
// Plugin Haimiya MD (game/mafia.js) — dijalankan lewat lib/haimiya-bridge.js
module.exports = require('../../haimiya/lib/haimiya-bridge.js').bridge(require('../../haimiya/lib/haimiya/plugins/game/mafia.js'), { category: 'game', name: 'game-mafia' })
