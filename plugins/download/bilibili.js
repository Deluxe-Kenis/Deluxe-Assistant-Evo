import legacy from '../../lib/download/bilibili.js'
const handler = legacy.handler || legacy
export default {
  name: 'bilibili',
  alias: ["bstation"],
  category: 'download',
  desc: 'Info dan download video Bilibili/Bstation',
  async run(ctx) {
    const { sock, m, text, args = [], prefix, command, reply } = ctx
    const fake = {
      chat: m.chat,
      key: m.msg?.key || m.key, message: m.msg?.message,
      quoted: m.quoted,
      text: m.text || '',
      body: m.text || '',
      args,
      prefix,
      command,
      pushName: m.pushName || '',
      reply: (value) => reply(String(value)),
      react: (emoji) => sock.sendMessage(m.chat, { react: { text: emoji, key: m.msg?.key || m.key } }).catch(() => null)
    }
    return handler(fake, {
      sock,
      conn: sock,
      text: String(text || ''),
      args,
      prefix,
      usedPrefix: prefix,
      command,
      reply: fake.reply
    })
  }
}
