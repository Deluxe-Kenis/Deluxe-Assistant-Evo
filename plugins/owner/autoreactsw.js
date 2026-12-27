// cr: Haimiya MD (fitur dari Furina MD)
/*
 * Plugin : autoreactsw — otomatis lihat (read) + beri reaksi emoji acak ke status WA kontak.
 * Pakai  : .autoreactsw            -> lihat status
 *          .autoreactsw on|off     -> nyalakan / matikan
 *          .autoreactsw read on|off -> hanya lihat status tanpa react (opsional)
 * Syarat : khusus owner. Disimpan di database/config.json (autoreactsw, autoreactsw_react).
 * Catatan: index.js mengabaikan status@broadcast, jadi plugin ini memasang listener sendiri lewat init(sock).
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
  desc: 'Auto lihat + react status WA (.autoreactsw on|off)',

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
          if (msg.messageTimestamp && Date.now() / 1000 - Number(msg.messageTimestamp) > 300) continue // status lama (backlog) dilewati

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
    const label = (v) => (v ? '🟢 aktif' : '⚪ nonaktif')
    const info = () => [
      '*▢ AUTO REACT STATUS*',
      `Auto lihat status : ${label(isOn())}`,
      `Auto react emoji  : ${label(isOn() && reactOn())}`,
      '',
      `${prefix}autoreactsw on | off`,
      `${prefix}autoreactsw read on | off  (react saja dimatikan, tetap lihat status)`
    ].join('\n')

    if (!args.length) return reply(info())
    if (args[0] === 'read') {
      if (!['on', 'off'].includes(args[1])) return reply(info())
      config.set('autoreactsw_react', args[1] === 'on')
      return reply(`･ﾟ✦ Auto react emoji: *${args[1] === 'on' ? 'aktif' : 'nonaktif'}*`)
    }
    if (!['on', 'off'].includes(args[0])) return reply(info())
    const want = args[0] === 'on'
    if (want === isOn()) return reply(`･ﾟ✦ Auto react status sudah *${args[0]}*.`)
    config.set('autoreactsw', want)
    return reply(want ? '✅ Auto lihat + react status diaktifkan.' : '❌ Auto react status dimatikan.')
  }
}
