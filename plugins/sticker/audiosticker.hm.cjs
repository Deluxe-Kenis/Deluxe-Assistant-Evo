// cr: haimiya md saca
// .audiosticker / .asticker / .stikaudio / .as3 — Audio Sticker V3 (lib/audiosticker2.js).
// • Ketik perintah TANPA media -> bot minta GAMBAR/STIKER dulu, lalu AUDIO, lalu digabung jadi satu stiker bersuara.
//   (kirim biasa saja, tidak perlu reply; ketik "batal" untuk membatalkan; penangkap pesannya: audiosticker.hook.js)
// • Video + perintah tetap jalan, begitu juga reply audio / reply gambar + perintah. Fps dijaga, opsi -full|-square|-circle|-avatar.
// Perintah V2 langsung tetap ada: .audiosticker2 / .as2 (plugins/sticker/audiosticker2.js), kirim ke saluran: .as2ch
'use strict'
const { execute } = require('../../haimiya/lib/audiosticker2')

module.exports = {
  name: 'audiosticker',
  command: ['audiosticker', 'asticker', 'stikaudio', 'audiostickerv3', 'as3'],
  category: 'sticker',
  emoji: '🔊',
  desc: 'Audio sticker V3: bot minta gambar dulu lalu audio, digabung jadi stiker bersuara',
  usage: '(tanpa media) lalu kirim gambar → kirim audio | reply video + .audiosticker [detik 1-50] [-full|-square|-circle] [-avatar]',
  selfReact: true,
  run: async (ctx) => execute({ ...ctx, jid: ctx.from })
}
