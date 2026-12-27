// cr: haimiya md saca
// owner/blacklistmem (hook) — kick otomatis member yang ada di blacklist saat masuk grup. Perintah: .blacklistmem
const BL = require('../../haimiya/lib/blacklistmem.js')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const strip = (v) => String(v || '').replace(/:\d+@/, '@')

async function onParticipants(sock, ev) {
  const { id, participants, action } = ev || {}
  if (!id || action !== 'add') return
  const black = BL.list()
  if (!black.length) return
  for (const p of participants || []) {
    const ids = (typeof p === 'string' ? [p] : [p?.id, p?.jid, p?.lid, p?.phoneNumber]).filter(Boolean).map(strip)
    const hit = ids.find((x) => black.includes(x))
    if (!hit) continue
    try {
      const target = ids.find((x) => x.endsWith('@s.whatsapp.net')) || hit
      await sock.sendMessage(id, { text: `@${target.split('@')[0]} Kamu ada di daftar blacklist dan tidak diizinkan masuk grup ini.`, mentions: [target] }).catch(() => {})
      await sleep(2000)
      await sock.groupParticipantsUpdate(id, [typeof p === 'string' ? p : (p?.id || hit)], 'remove')
      console.log('[BLACKLIST KICK]', hit, 'dari', id)
    } catch (err) {
      console.log('[BLACKLIST KICK] gagal:', err?.message || err)
    }
  }
}

module.exports = { hook: true, name: 'blacklistmem', onParticipants }
