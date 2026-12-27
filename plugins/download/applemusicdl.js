import handler from '../../lib/download/applemusicdl.js'
export default {
  name: 'applemusicdl',
  alias: ['amcari', 'amplay'],
  category: 'download',
  desc: 'Cari dan unduh audio dari Apple Music',
  async run(ctx) {
    const { sock, m, text = '', prefix = '.', command = 'applemusicdl', reply } = ctx
    const fake = { chat: m.chat, key: m.msg?.key || m.key, message: m.msg?.message, quoted: m.quoted, pushName: m.pushName || '' }
    return handler(fake, { sock, text: String(text || ''), command, prefix, reply })
  }
}
