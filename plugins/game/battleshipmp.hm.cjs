// cr: haimiya md saca — Battleship Multiplayer (rich HTML) dari Haimiya AI MD
// .battleshipmp  -> kartu game realtime antar perangkat (buat/gabung room lewat kode room di dalam kartu)
// Atur relay di settings.js bila perlu:  global.battleshipmp = { wsUrl: 'wss://...', webUrl: 'https://...' }
'use strict'
const bs = require('../../haimiya/lib/battleshipmp')

module.exports = {
  name: 'battleshipmp',
  command: ['battleshipmp', 'bsmp'],
  category: 'game',
  desc: 'Battleship multiplayer realtime antar perangkat (kartu HTML)',
  usage: '',
  run: async ({ sock, msg, from, sender, react, reply }) => {
    react && react('🚢')
    try {
      const who = { pushName: msg.pushName, sender, key: msg.key, chat: from }
      const identity = bs.getWhatsAppIdentity(who)
      const stickers = await bs.resolveStickers()
      const html = bs.createGameHTML(identity, stickers)
      await bs.sendBattleshipMP(sock, { chat: from }, html)
      react && react('✅')
    } catch (e) {
      console.log('[battleshipmp]', e)
      react && react('❌')
      reply('Gagal mengirim BattleshipMP: ' + (e.message || e))
    }
  }
}
