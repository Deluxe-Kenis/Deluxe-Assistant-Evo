// Cadangan .vslirik2 / .vslirik3: kalau API video gagal, render lewat .lyricsdev. true = video terkirim.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const _exports = async ({ sock, m, prefix, reply, title, part }) => {
  let terkirim = false
  const s = Object.create(sock)
  s.sendMessage = async (jid, content, opt) => {
    const hasil = await sock.sendMessage(jid, content, opt)
    if (content?.video) terkirim = true
    return hasil
  }
  const m2 = Object.create(m)
  Object.defineProperty(m2, 'text', { value: `${prefix}lyricsdev ${title} | ${part}`, configurable: true })
  await reply('⚠️ Server video gagal, pindah ke render cadangan...')
  await require('../plugins/maker/lyricsdev').run({ sock: s, m: m2, text: `${title} | ${part}`, prefix, command: 'lyricsdev', reply })
  return terkirim
}

export default _exports
export { _exports as 'module.exports' }
