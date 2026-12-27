// cr: haimiya md saca
// Plugin Haimiya MD (game/rich-pacman.js) — dijalankan lewat lib/haimiya-bridge.js
module.exports = require('../../haimiya/lib/haimiya-bridge.js').bridge(require('../../haimiya/lib/haimiya/plugins/game/rich-pacman.js'), { category: 'game', name: 'game-rich-pacman' })
