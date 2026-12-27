// Fitur ai/reze-ai — kode inti di engine/engine7
module.exports = require('../../lib/engine/engine7').plugin("ai/reze-ai", {
  "name": "reze-ai",
  "command": [
    "reze-ai-zenith",
    "rezeai-zenith",
    "reze-zenith"
  ],
  "category": "ai",
  "desc": "Chat dengan Haimiya — Asisten bot cerdas",
  "usage": ".reze-ai <pertanyaan>",
  "owner": false,
  "group": false,
  "private": false,
  "premium": false,
  "cooldown": 10,
  "energi": 2,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
})
