// cr: reze ai md (porting) — akun VIU premium gratis, device_id based
import legacy from '../../lib/premium/viuprem.js'
import _m99 from '../../lib/hm/utils.js'
const { getQuotedText } = _m99

export default {
  name: 'viuprem',
  command: ['viuprem', 'viupremium', 'viu'],
  category: 'premium',
  desc: 'Ambil akun VIU premium gratis dari server publik (device_id based)',
  usage: '[device_id] / --device <id> / help',
  limit: true,
  async run(ctx) {
    const { sock, m, text, prefix, command, reply, msg } = ctx
    const quotedText = getQuotedText(msg)
    const fake = {
      chat: m.chat,
      key: msg.key,
      quoted: quotedText ? { text: quotedText, body: quotedText } : null,
      reply: (value) => reply(String(value))
    }
    return legacy.handler(fake, {
      sock,
      text: String(text || ''),
      prefix,
      command,
      reply: fake.reply
    })
  }
}
