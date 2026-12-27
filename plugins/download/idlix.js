import legacy from '../../lib/download/idlix.js'
const handler = legacy.handler || legacy
export default {
  name: 'idlix',
  alias: ["nontonfilm", "serialtv"],
  category: 'download',
  desc: 'Cari film dan serial melalui IDLIX',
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
