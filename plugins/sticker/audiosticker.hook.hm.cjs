// cr: haimiya md saca
// Hook pasif Audio Sticker V3: menangkap gambar/stiker lalu audio yang dikirim SETELAH perintah .audiosticker (tanpa media).
// Cuma aktif untuk pengirim yang sedang punya sesi (10 menit); selain itu langsung return false, tidak memengaruhi pesan lain.
'use strict'
const { wizardPassive } = require('../../haimiya/lib/audiosticker2')

module.exports = {
  hook: true,
  name: 'audiosticker-wizard',
  passive: async (ctx) => wizardPassive(ctx)
}
