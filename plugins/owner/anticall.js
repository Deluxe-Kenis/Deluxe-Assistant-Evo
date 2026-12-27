// #anticall off|tolak|block — rechaza llamadas entrantes al número del bot (opcionalmente bloquea al que llama).
// Movido de Haimiya MD. El listener 'call' se registra mediante init(sock) (idempotente por socket).
import config from '../../lib/config.js'
import access from '../../lib/access.js'

const MODES = {
  off: 'Las llamadas se permiten (anti-call desactivado).',
  tolak: 'Las llamadas se rechazan automáticamente y el que llama recibe aviso.',
  block: 'Las llamadas se rechazan y el que llama queda bloqueado.'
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
  desc: 'Rechazar / bloquear llamadas entrantes (#anticall off|tolak|block)',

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
          if (access.isOwner([from, call.callerPn].filter(Boolean))) continue // el owner no se rechaza
          await sock.rejectCall(call.id, from)
          await sock.sendMessage(from, { text: '📵 El bot no acepta llamadas. Por favor, escribe por chat.' }).catch(() => {})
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
      return reply(`*▢ ANTI-CALL*\nEstado: *${now}*\n${MODES[now]}\n\n${prefix}anticall off\n${prefix}anticall tolak\n${prefix}anticall block`)
    }
    if (mode === now) return reply(`･ﾟ✦ Anti-call ya está en *${mode}*.`)
    config.set('anticall', mode)
    return reply(`･ﾟ✦ Anti-call: *${mode}*\n${MODES[mode]}`)
  }
}
