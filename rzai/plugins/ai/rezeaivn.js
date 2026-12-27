// Fitur ai/rezeaivn — kode inti di engine/engine1
module.exports = require('../../lib/engine/engine1').plugin("ai/rezeaivn", {
  "name": "rezeaivn",
  "command": [
    "rezeaivn",
    "rezevn",
    "aivn"
  ],
  "category": "ai",
  "desc": "Ngobrol sama Haimiya, jawabannya dalam bentuk voice note berbahasa Jepang. Wajib pilih gaya bicara -1 (idol ceria) atau -2 (sisi asli Ai, tenang & dingin). Tambah ",
  "usage": ".rezeaivn <-1/-2> [-]<teks>",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "cooldown": 8,
  "energi": 1,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
})
