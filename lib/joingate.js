// Wajib join saluran WhatsApp sebelum memakai bot (aktif lewat .wajibjoin on).
// CATATAN: WhatsApp tidak menyediakan cara bagi bot untuk memeriksa apakah SEORANG user sudah follow saluran,
// jadi verifikasinya berbasis konfirmasi: user menekan tombol "Sudah Join" / ketik .sudahjoin.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import config from './config.js'
import _m37 from './util.js'
const { digits } = _m37

const FILE = path.join(__dirname, '..', 'database', 'joined.json')
const read = () => { try { const o = JSON.parse(fs.readFileSync(FILE, 'utf8')); return o && typeof o === 'object' ? o : {} } catch { return {} } }
const write = (o) => { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(o, null, 2)) }
const nums = (ids) => [].concat(ids).map((i) => digits(String(i || '').split('@')[0].split(':')[0])).filter(Boolean)

const isOn = () => config.get('requireJoin') === true
const links = () => {
  const v = config.get('joinLinks')
  const arr = Array.isArray(v) && v.length ? v : [config.get('linkChannel')]
  return arr.filter((l) => /^https?:\/\//.test(String(l || '')) && !/xxxxxxxx/.test(l))
}
const DAY = 86400000
const ttlDays = () => { const v = Number(config.get('joinTtlDays')); return Number.isFinite(v) && v >= 0 ? v : 3 } // 0 = konfirmasi tidak kedaluwarsa
const isJoined = (ids) => { // konfirmasi kedaluwarsa setelah ttlDays hari -> user harus menekan "Sudah Join" lagi
  const o = read(), t = ttlDays()
  return nums(ids).some((n) => n in o && (t === 0 || Date.now() - o[n] < t * DAY))
}
function markJoined(ids) { const o = read(), n = nums(ids); if (!n.length) return false; for (const x of n) o[x] = Date.now(); write(o); return true } // simpan semua id (nomor & LID) supaya cocok di mana pun
function reset(ids) { const o = read(); let hit = false; for (const n of nums(ids)) if (n in o) { delete o[n]; hit = true } if (hit) write(o); return hit }
const count = () => Object.keys(read()).length

async function denied(ctx) {
  const { m, sock, prefix: p } = ctx
  const ls = links()
  const text = `\`⌜ ᴡᴀᴊɪʙ ᴊᴏɪɴ sᴀʟᴜʀᴀɴ ⌟\`
> ◦  ɪɴғᴏ : _*ᴋᴀᴍᴜ ʙᴇʟᴜᴍ ᴊᴏɪɴ sᴀʟᴜʀᴀɴ ʙᴏᴛ*_
> ◦  ᴄᴀʀᴀɴʏᴀ : *1. ᴊᴏɪɴ sᴀʟᴜʀᴀɴ ᴅɪ ʙᴀᴡᴀʜ · 2. ᴛᴇᴋᴀɴ "sᴜᴅᴀʜ ᴊᴏɪɴ" ᴀᴛᴀᴜ ᴋᴇᴛɪᴋ ${p}sudahjoin · 3. ᴅᴀғᴛᴀʀ ${p}daftar*
${ls.length ? ls.map((l, i) => `\n${ls.length > 1 ? `Saluran ${i + 1}: ` : 'Saluran: '}${l}`).join('') : '\n_(link saluran belum diatur owner)_'}`
  try {
    const btn = (name, label, extra) => ({ buttonId: label, buttonText: { displayText: label }, type: 1, nativeFlowInfo: { name, paramsJson: JSON.stringify(extra) } })
    const buttons = [
      ...ls.slice(0, 2).map((l, i) => btn('cta_url', ls.length > 1 ? `Join Saluran ${i + 1}` : 'Join Saluran', { display_text: ls.length > 1 ? `Join Saluran ${i + 1}` : 'Join Saluran', url: l, merchant_url: l })),
      btn('quick_reply', 'Sudah Join', { display_text: 'Sudah Join ✅', id: `${p}sudahjoin` })
    ]
    await require('./menustyle').relay(ctx, {
      buttonsMessage: { headerType: 1, contentText: text, footerText: `© ${config.get('botName') || 'Haimiya MD'}`, buttons, contextInfo: { mentionedJid: [m.sender] } }
    })
  } catch (e) {
    console.error('[joingate:button]', e.message)
    await sock.sendMessage(m.chat, { text: `${text}\n\nSetelah join ketik *${p}sudahjoin*` }, { quoted: m.msg })
  }
}

const _exports = { ttlDays, isOn, links, isJoined, markJoined, reset, count, denied }

export default _exports
export { _exports as 'module.exports' }
