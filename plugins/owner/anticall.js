// .anticall off|tolak|block — tolak telepon masuk ke nomor bot (opsional blokir penelepon).
// Dipindah dari Haimiya MD. Listener 'call' dipasang lewat init(sock) (idempotent per socket).
import config from '../../lib/config.js'
import access from '../../lib/access.js'

const MODES = {
  off: 'Telepon dibiarkan (anti-call mati).',
  tolak: 'Telepon otomatis ditolak, penelepon diberi tahu.',
  block: 'Telepon ditolak dan penelepon diblokir.'
}
const ALIAS = { on: 'tolak', reject: 'tolak', nonaktif: 'off', mati: 'off', blokir: 'block' }
const hooked = new WeakSet()

const current = () => {
  const v = String(config.get('anticall') || 'off').toLowerCase()
  return v === 'tolak' || v === 'block' ? v : 'off'
}

export default {
  platform: 'whatsapp',
  name: 'anticall',
  category: 'owner',
  owner: true,
  desc: 'Tolak / blokir telepon masuk (.anticall off|tolak|block)',

  init(sock) {
    if (!sock?.ev || hooked.has(sock)) return
    hooked.add(sock)
    sock.ev.on('call', async (calls) => {
      const mode = current()
      if (mode === 'off') return
      for (const call of calls || []) {
        if (call.status !== 'offer') continue
        const from = call.from || call.chatId
        if (!from) continue
        try {
          if (access.isOwner([from, call.callerPn].filter(Boolean))) continue // owner tidak ditolak
          await sock.rejectCall(call.id, from)
          await sock.sendMessage(from, { text: '📵 Bot tidak menerima panggilan. Silakan chat saja.' }).catch(() => {})
          if (mode === 'block') await sock.updateBlockStatus(from, 'block').catch(() => {})
        } catch (e) { console.error('[anticall]', e.message) }
      }
    })
  },

  async run({ text, prefix, reply }) {
    const now = current()
    const arg = String(text || '').trim().toLowerCase().split(/\s+/)[0]
    const mode = ALIAS[arg] || arg
    if (!MODES[mode]) {
      return reply(`*▢ ANTI-CALL*\nStatus: *${now}*\n${MODES[now]}\n\n${prefix}anticall off\n${prefix}anticall tolak\n${prefix}anticall block`)
    }
    if (mode === now) return reply(`･ﾟ✦ Anti-call sudah *${mode}*.`)
    config.set('anticall', mode)
    return reply(`･ﾟ✦ Anti-call: *${mode}*\n${MODES[mode]}`)
  }
}
