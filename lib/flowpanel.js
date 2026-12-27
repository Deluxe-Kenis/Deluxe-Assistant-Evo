// Panel tombol interaktif (native flow: daftar pilihan + tombol cepat) yang bisa dimatikan.
//   .setmode button off  -> semua panel jadi teks biasa     |   .setmode button on -> tombol interaktif (default)
// Dipakai: plugins/jpm/vanextra.js, plugins/jpm/pushkontak.js. Klik tombol = id perintah (dibaca handler.js: flowId).
// Gagal kirim tombol -> otomatis jatuh ke teks.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import config from './config.js'

const isOn = () => {
  const v = config.get('buttonMode')
  return !(v === false || String(v).toLowerCase() === 'false' || String(v).toLowerCase() === 'off')
}

// { text, footer, quick:[{label,id}], list:{ title, sections:[{title, rows:[{title,id,description}]}] } }
async function send(ctx, panel) {
  const { sock, m, reply } = ctx
  const text = String(panel.text || '')
  if (!isOn() || (ctx.platform && ctx.platform !== 'whatsapp')) return reply(text)
  try {
    const buttons = []
    if (panel.list) buttons.push({ name: 'single_select', buttonParamsJson: JSON.stringify({ title: panel.list.title || 'Pilih', sections: panel.list.sections }) })
    for (const q of panel.quick || []) buttons.push({ name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: q.label, id: q.id }) })
    if (!buttons.length) return reply(text)
    const content = { interactiveMessage: { body: { text }, ...(panel.footer ? { footer: { text: panel.footer } } : {}), nativeFlowMessage: { buttons, messageParamsJson: '{}' } } }
    return await require('./flowbtn').relay(sock, m.chat, content, { quoted: m.msg })
  } catch (e) {
    console.warn('[flowpanel] tombol gagal, kirim teks:', e.message)
    return reply(text)
  }
}

const _exports = { isOn, send }

export default _exports
export { _exports as 'module.exports' }
