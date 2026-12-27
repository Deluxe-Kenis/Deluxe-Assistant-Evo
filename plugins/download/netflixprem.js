// cr: reze ai md (porting) — generator token login Netflix (nftoken) via api.jaky.dev
import legacy from '../../lib/premium/netflixprem.js'

export default {
  name: 'netflixprem',
  command: ['netflixprem', 'nftokenprem'],
  category: 'premium',
  desc: 'Generate token login Netflix (nftoken) 1-5 sekaligus, premium/owner only',
  usage: '<jumlah 1-5> [kode negara]',
  limit: true,
  async run(ctx) {
    const { sock, m, msg, text, prefix, isOwner, isPremium, reply } = ctx
    const fake = {
      ...msg,
      chat: m.chat,
      key: msg.key,
      reply: (value) => reply(String(value))
    }
    return legacy.handler(fake, {
      sock,
      text: String(text || ''),
      prefix,
      isOwner,
      isPremium,
      reply: fake.reply
    })
  }
}
