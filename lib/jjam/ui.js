// Tombol & progres untuk JJAM (pengganti helper UI bawaan Haimiya MD)
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import config from '../config.js'

function markSent(res) {
  const id = res?.key?.id
  if (!id) return
  const map = (global.__ccMakerSentIds ||= new Map())
  map.set(id, Date.now())
  if (map.size > 200) map.delete(map.keys().next().value)
}

const footer = () => `© ${config.get('botName') || global.botName || 'Bot'}`

async function relayButtons(sock, m, caption, buttons) {
  const msg = await require('../flowbtn').relay(sock, m.chat, {
    buttonsMessage: { headerType: 1, contentText: caption, footerText: footer(), buttons, contextInfo: { mentionedJid: [m.sender] } }
  }, { quoted: m })
  markSent(msg)
  return msg
}

const button = (buttonId, label, type, name, params) => ({
  buttonId, buttonText: { displayText: label }, type, nativeFlowInfo: { name, paramsJson: JSON.stringify(params) }
})

async function quickButtons(sock, m, { caption, buttons = [] }) {
  const list = buttons.filter((b) => b?.id && b?.text)
  try {
    return await relayButtons(sock, m, caption, list.map((b) => button(b.id, b.text, 1, 'quick_reply', { display_text: b.text, id: b.id })))
  } catch (e) {
    console.log('[jjam] tombol gagal, kirim teks:', e.message)
    return sock.sendMessage(m.chat, { text: `${caption}\n\n${list.map((b) => `• ${b.text}: ${b.id}`).join('\n')}` }, { quoted: m })
  }
}

async function singleSelect(sock, m, { caption, buttonTitle = 'Pilih', sections = [], fallbackText }) {
  const list = sections.filter((s) => s?.rows?.length)
  try {
    return await relayButtons(sock, m, caption, [button('select_option', buttonTitle, 4, 'single_select', { title: buttonTitle, sections: list })])
  } catch (e) {
    console.log('[jjam] list gagal, kirim teks:', e.message)
    const rows = list.flatMap((s) => s.rows).map((r) => `• ${r.title}: ${r.id}`).join('\n')
    return sock.sendMessage(m.chat, { text: fallbackText || `${caption}\n\n${rows}` }, { quoted: m })
  }
}

// satu pesan progres yang di-edit berulang
function progress(sock, m, title) {
  let key = null
  let queue = Promise.resolve()
  const show = (text) => (queue = queue.then(async () => {
    const res = await sock.sendMessage(m.chat, key ? { text, edit: key } : { text }, key ? {} : { quoted: m })
    if (!key) { key = res?.key || null; markSent(res) }
  }).catch(() => {}))
  return {
    update: (status, step = '', detail = '') => show(`「 ${title} 」\n${step}\n${status}\n${detail}`.trim()),
    finish: (status) => show(`「 ${title} 」\n${status}`)
  }
}

const _exports = { markSent, quickButtons, singleSelect, progress }

export default _exports
export { _exports as 'module.exports' }
