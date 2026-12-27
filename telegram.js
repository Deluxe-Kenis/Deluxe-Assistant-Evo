// Jalankan bot HANYA di Telegram:  node telegram.js   (atau npm run telegram)
// Setara dengan: PLATFORM=telegram node index.js
process.env.PLATFORM = 'telegram'
await import('./index.js')
