// cr: haimiya md saca
// Plugin Haimiya MD (downloader/play2.js) — dijalankan lewat lib/haimiya-bridge.js
module.exports = require('../../haimiya/lib/haimiya-bridge.js').bridge(require('../../haimiya/lib/haimiya/plugins/downloader/play2.js'), { category: 'downloader', name: 'downloader-play2' })
