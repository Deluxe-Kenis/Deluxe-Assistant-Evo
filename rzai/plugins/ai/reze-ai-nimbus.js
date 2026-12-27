// Fitur engine3/ai/reze-ai — kode inti di engine/engine3
module.exports = require('../../lib/engine/engine3').plugin("ai/reze-ai", {
  "name": "reze-ai",
  "command": [
    "reze-ai",
    "rezeai",
    "Haimiya"
  ],
  "category": "ai",
  "desc": "Chat dengan Haimiya — Asisten bot cerdas",
  "usage": ".reze-ai <pertanyaan>",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "admin": false,
  "botAdmin": false,
  "cooldown": 10,
  "energi": 2,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
})
