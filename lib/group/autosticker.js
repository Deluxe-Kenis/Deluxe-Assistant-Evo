// Auto sticker per grup: foto/video yang dikirim (tanpa perintah) otomatis dijadikan stiker. Diatur lewat .autosticker on|off
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import _m26 from '../hm/store.js'
const { createStore } = _m26
const { normalizeMessageContent } = require('@whiskeysockets/baileys')
const st = require('../basic/sticker')

const store = createStore('autosticker', { groups: {} })
const busy = new Set()
const isOn = (chat) => store.data.groups[chat] === true
function setOn(chat, on) { if (on) store.data.groups[chat] = true; else delete store.data.groups[chat]; store.save() }

// dipanggil handler.js untuk pesan grup non-perintah
async function handle(sock, m, config) {
  if (!m.isGroup || m.fromMe || !isOn(m.chat)) return false
  if (m.type !== 'imageMessage' && m.type !== 'videoMessage') return false
  const node = normalizeMessageContent(m.msg?.message)?.[m.type]
  if (!node || (m.type === 'videoMessage' && Number(node.seconds || 0) > 10)) return false // video > 10 dtk dilewati
  if (busy.has(m.chat)) return false // satu proses per grup, cegah banjir
  busy.add(m.chat)
  try {
    const buf = await m.download()
    const webp = m.type === 'videoMessage' ? await st.fromVideo(buf) : await st.fromImage(buf)
    const sticker = await st.setExif(webp, config.get('packname') || 'Haimiya MD', config.get('author') ?? '')
    await sock.sendMessage(m.chat, { sticker }, { quoted: m.msg })
    return true
  } catch (e) { console.error('[autosticker]', e.message); return false } finally { busy.delete(m.chat) }
}
const _exports = { handle, isOn, setOn }

export default _exports
export { _exports as 'module.exports' }
