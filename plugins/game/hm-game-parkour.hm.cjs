// cr: haimiya md saca
// Plugin Haimiya MD (game/parkour.js) — dijalankan lewat lib/haimiya-bridge.js
module.exports = require('../../haimiya/lib/haimiya-bridge.js').bridge(require('../../haimiya/lib/haimiya/plugins/game/parkour.js'), { category: 'game', name: 'game-parkour' })
