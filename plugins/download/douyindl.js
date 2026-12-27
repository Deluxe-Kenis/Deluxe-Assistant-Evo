import handler from '../../lib/download/douyindl.js'
export default {
  name: 'douyindl',
  alias: ['douyin'],
  category: 'download',
  desc: 'Download video/audio dari Douyin',
  async run(ctx) {
    const { sock, m, text = '', prefix = '.', command = 'douyindl', reply } = ctx
    const fake = {
      chat: m.chat, key: m.msg?.key || m.key, message: m.msg?.message, quoted: m.quoted,
      text: String(text || '').trim(), prefix, command,
      reply: (v) => reply(String(v)),
      react: (emoji) => sock.sendMessage(m.chat, { react: { text: emoji, key: m.msg?.key || m.key } }).catch(() => null)
    }
    sock.sendMedia = sock.sendMedia || (async (chat, url, caption, quoted, opts = {}) => {
      const type = opts.type === 'audio' ? 'audio' : 'video'
      return sock.sendMessage(chat, { [type]: { url }, ...(caption ? { caption } : {}), mimetype: type === 'audio' ? 'audio/mpeg' : 'video/mp4' }, { quoted: m.msg || m })
    })
    return handler(fake, { sock })
  }
}
