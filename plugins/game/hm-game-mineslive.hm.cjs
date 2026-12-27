// cr: haimiya md saca
// Plugin Haimiya MD (game/mineslive.js) — dijalankan lewat lib/haimiya-bridge.js
module.exports = require('../../haimiya/lib/haimiya-bridge.js').bridge(require('../../haimiya/lib/haimiya/plugins/game/mineslive.js'), { category: 'game', name: 'game-mineslive' })
