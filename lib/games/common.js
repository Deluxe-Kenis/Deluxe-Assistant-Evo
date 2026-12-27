// Helper bersama untuk ludo, monopoli, dan blackjack (port dari van: lib/games/common.js)
import _m21 from '../util.js'
const { digits } = _m21
import _m22 from './store.js'
const { store, save, wallet, coinOf, addCoin, idOf } = _m22

const now = () => Date.now()
const rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a
const pickRandom = (arr) => arr[Math.floor(Math.random() * arr.length)]
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
const fmt = (n) => Number(n || 0).toLocaleString('id-ID')
const num = (v, d = NaN) => { const n = parseInt(String(v ?? '').replace(/[^0-9-]/g, ''), 10); return Number.isFinite(n) ? n : d }
const tag = (jid) => '@' + idOf(jid)

// kirim teks ke chat game (quote ke pesan perintah)
const send = (A, text, mentions = []) =>
  A.sock.sendMessage(A.m.chat, { text: String(text), mentions: [...new Set(mentions)] }, { quoted: A.m.msg })

// cek admin grup (m.sender + m.altIds dicocokkan dengan peserta grup, id bisa PN atau LID)
async function isGroupAdmin(sock, m) {
  if (!m.isGroup) return false
  try {
    const md = await sock.groupMetadata(m.chat)
    const mine = new Set([m.sender, ...(m.altIds || [])].map((x) => digits(idOf(x))).filter(Boolean))
    return (md.participants || []).some((p) => p.admin &&
      [p.id, p.lid, p.jid, p.phoneNumber].filter(Boolean).some((x) => mine.has(digits(idOf(x)))))
  } catch { return false }
}

// ctx plugin Haimiya -> konteks "A" yang dipakai mesin game
async function makeA(ctx, { admin = false } = {}) {
  const { sock, m, args, reply, prefix, isOwner } = ctx
  return { sock, m, sender: m.sender, args, reply, prefix, isOwner, name: m.pushName || '', isAdmins: admin ? await isGroupAdmin(sock, m) : false }
}

const _exports = { store, save, wallet, coinOf, addCoin, idOf, now, rnd, pickRandom, shuffle, fmt, num, tag, send, isGroupAdmin, makeA }

export default _exports
export { _exports as 'module.exports' }
