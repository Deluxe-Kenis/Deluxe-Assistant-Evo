// cr: Haimiya MD (función de Furina MD)
/*
 * Plugin : autoreactsw — ve automáticamente (read) y reacciona con un emoji aleatorio a los estados WA de contactos.
 * Uso    : #autoreactsw            -> ver estado
 *          #autoreactsw on|off     -> activar / desactivar
 *          #autoreactsw read on|off -> solo ver estados sin reaccionar (opcional)
 * Requisito : solo owner. Se guarda en database/config.json (autoreactsw, autoreactsw_react).
 * Nota   : index.js ignora status@broadcast, así que este plugin registra su propio listener mediante init(sock).
 */
import config from '../../lib/config.js'

const EMOJIS = ['🔥', '✨', '🙌', '😎', '⭐', '⚡', '💯', '😊', '👍', '🤍', '🤣']
const hooked = new WeakSet()
const seen = new Set()

const isOn = () => config.get('autoreactsw') === true
const reactOn = () => config.get('autoreactsw_react') !== false

export default {
  platform: 'whatsapp',
  name: 'autoreactsw',
  alias: ['autoreactstatus', 'autoreadsw'],
  category: 'owner',
  owner: true,
  desc: 'Auto ver + reaccionar a estados WA (#autoreactsw on|off)',

  init(sock) {
    if (!sock?.ev || hooked.has(sock)) return
    hooked.add(sock)
    sock.ev.on('messages.upsert', async ({ messages, type }) => {
      if (!isOn()) return
      for (const msg of messages || []) {
        try {
          const key = msg.key
          if (!key || key.remoteJid !== 'status@broadcast' || key.fromMe || !msg.message) continue
          if (msg.message.protocolMessage || msg.message.reactionMessage) continue
          if (seen.has(key.id)) continue
          seen.add(key.id)
          if (seen.size > 500) seen.delete(seen.values().next().value)
          if (msg.messageTimestamp && Date.now() / 1000 - Number(msg.messageTimestamp) > 300) continue // se omite estado antiguo (backlog)

          await sock.readMessages([key]).catch((e) => console.error('[autoreactsw] read:', e.message))
          if (!reactOn()) continue
          const participant = key.participant || msg.participant
          if (!participant) continue
          const text = EMOJIS[Math.floor(Math.random() * EMOJIS.length)]
          await sock.sendMessage('status@broadcast', { react: { text, key } }, { statusJidList: [participant] })
        } catch (e) {
          if (!String(e.message).includes('media key')) console.error('[autoreactsw]', e.message)
        }
      }
    })
  },

  async run({ text, prefix, reply }) {
    const args = String(text || '').trim().toLowerCase().split(/\s+/).filter(Boolean)
    const label = (v) => (v ? '🟢 activo' : '⚪ inactivo')
    const info = () => [
      '*▢ AUTO REACT ESTADO*',
      `Auto ver estado     : ${label(isOn())}`,
      `Auto reaccionar     : ${label(isOn() && reactOn())}`,
      '',
      `${prefix}autoreactsw on | off`,
      `${prefix}autoreactsw read on | off  (solo se desactiva la reacción, se sigue viendo el estado)`
    ].join('\n')

    if (!args.length) return reply(info())
    if (args[0] === 'read') {
      if (!['on', 'off'].includes(args[1])) return reply(info())
      config.set('autoreactsw_react', args[1] === 'on')
      return reply(`･ﾟ✦ Auto reacción: *${args[1] === 'on' ? 'activa' : 'inactiva'}*`)
    }
    if (!['on', 'off'].includes(args[0])) return reply(info())
    const want = args[0] === 'on'
    if (want === isOn()) return reply(`･ﾟ✦ Auto react estado ya está *${args[0]}*.`)
    config.set('autoreactsw', want)
    return reply(want ? '✅ Auto ver + reaccionar a estados activado.' : '❌ Auto react estado desactivado.')
  }
}
