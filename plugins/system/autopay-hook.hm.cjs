// cr: haimiya md saca
// Hook: setelah bot terhubung, lanjutkan pemantauan tagihan QRIS & pesanan nomor virtual yang masih menunggu (juga setelah restart / pm2 reload)
const AP = require('../../haimiya/lib/autopay')
const NK = require('../../haimiya/lib/aonokos')

module.exports = {
  name: 'autopay-hook',
  hook: true,
  init(sock) {
    AP.resume(sock)
    NK.resume(sock)
  }
}
