import legacy from '../../lib/canvas/fakespotify.js'
export default {
  name: 'fakespotify',
  alias: ['spotifyfake'],
  category: 'maker',
  desc: 'Membuat tampilan pemutar Spotify palsu untuk desain/meme.',
  async run(ctx) {
    const { m, sock, text, reply, prefix, command } = ctx
    const fake = {
      ...m,
      text: String(text || ''),
      prefix,
      command,
      reply: (value) => reply(String(value)),
      quoted: m.quoted,
      msg: m.msg || m,
      key: m.msg?.key || m.key
    }
    return legacy.handler(fake, { sock, text: String(text || ''), reply, prefix, command })
  }
}
