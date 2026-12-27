// Plugin jjam — render preset Alight Motion (versi Haimiya MD, creator: rnzdzy). Logika ada di lib/jjam/.
import createJjam from '../../lib/jjam/engine.js'
import access from '../../lib/access.js'

const sessionKey = (m) => `${m.chat}:${String(m.sender || '').split('@')[0].split(':')[0]}`

export default {
  name: 'jjam',
  alias: ['jam', 'renderjam', 'amadd', 'amset'],
  category: 'generator',
  desc: 'Render preset Alight Motion (check, frame, pilih project, ganti foto/audio/teks, ekspor)',
  platform: 'whatsapp',
  hasSession(m) {
    return !!global.__amRenderSessions?.has(sessionKey(m))
  },
  // foto/video/audio atau ketikan tanpa prefix selama sesi aktif
  async intercept({ sock, m, config }) {
    const prefix = [].concat(config.get('prefix') || ['.'])[0]
    const ids = [m.sender, ...m.altIds]
    const isOwner = m.fromMe || access.isOwner(ids)
    const isPremium = isOwner || access.isPremium(ids)
    return createJjam({ sock, m, prefix, isOwner, isPremium }).intercept()
  },
  async run(ctx) {
    const { sock, m, text = '', prefix = '.', command = 'jjam', isOwner, isPremium } = ctx
    const cmd = command === 'amadd' || command === 'amset' ? 'amadd' : 'jjam'
    return createJjam({ sock, m, text, command: cmd, prefix, isOwner, isPremium }).run()
  }
}
