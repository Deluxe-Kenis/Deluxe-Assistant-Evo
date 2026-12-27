// Pengingat: .ingatkan 30m minum obat | 14:30 meeting | besok 08:00 olahraga | 1h30m rapat
//            .listingat   .delingat <no|all>
// Disimpan di database/reminders.json; timer jalan lewat init(sock).
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import _m208 from '../../lib/util.js'
const { digits } = _m208

const FILE = path.join(__dirname, '..', '..', 'database', 'reminders.json')
const WIB = 7 * 36e5
const MIN_MS = 10_000, MAX_MS = 365 * 864e5, MAX_PER_USER = 20
const UNIT = { s: 1e3, detik: 1e3, m: 6e4, menit: 6e4, h: 36e5, jam: 36e5, d: 864e5, hari: 864e5, w: 6048e5, minggu: 6048e5 }

const read = () => { try { const a = JSON.parse(fs.readFileSync(FILE, 'utf8')); return Array.isArray(a) ? a : [] } catch { return [] } }
const write = (a) => { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(a, null, 2)) }
const num = (jid) => digits(String(jid).split('@')[0].split(':')[0])
const mine = (r, sender) => num(r.sender) === num(sender)

const formatWib = (t) => { const d = new Date(t + WIB); return `${d.toISOString().slice(0, 10)} ${d.toISOString().slice(11, 16)} WIB` }
function remaining(t) {
  let s = Math.max(0, Math.round((t - Date.now()) / 1000))
  const d = Math.floor(s / 86400); s %= 86400
  const h = Math.floor(s / 3600); s %= 3600
  const m = Math.floor(s / 60)
  return [d && `${d} hari`, h && `${h} jam`, (m || (!d && !h)) && `${m} menit`].filter(Boolean).join(' ')
}

function parseSpan(tok) {
  const s = String(tok || '').toLowerCase()
  const re = /(\d+)\s*(detik|menit|minggu|jam|hari|s|m|h|d|w)/g
  if (s.replace(re, '').trim()) return null
  let total = 0, hit = false
  for (const [, n, u] of s.matchAll(re)) { total += Number(n) * UNIT[u]; hit = true }
  return hit ? total : null
}
function parseClock(tok, dayOffset, now) {
  const mm = String(tok || '').match(/^(?:jam)?(\d{1,2})[:.](\d{2})$/i)
  if (!mm) return null
  const h = Number(mm[1]), min = Number(mm[2])
  if (h > 23 || min > 59) return null
  const w = new Date(now + WIB)
  let t = Date.UTC(w.getUTCFullYear(), w.getUTCMonth(), w.getUTCDate() + dayOffset, h, min) - WIB
  if (dayOffset === 0 && t <= now) t += 864e5
  return t
}

let timer = null
let sockRef = null
async function tick() {
  if (!sockRef) return
  const all = read()
  const due = all.filter((r) => r.due <= Date.now())
  if (!due.length) return
  write(all.filter((r) => r.due > Date.now()))
  for (const r of due) {
    await sockRef.sendMessage(r.chat, { text: `⏰ *PENGINGAT*\n@${num(r.sender)}\n\n${r.text}`, mentions: [r.sender] }).catch(() => {})
  }
}

export default {
  platform: 'whatsapp',
  name: 'ingatkan',
  alias: ['listingat', 'delingat'],
  category: 'tools',
  desc: 'Pengingat (.ingatkan 30m minum obat, .listingat, .delingat)',

  init(sock) {
    sockRef = sock
    if (timer) clearInterval(timer)
    timer = setInterval(() => tick().catch((e) => console.error('[ingatkan]', e.message)), 15_000)
    timer.unref?.()
  },

  async run({ m, command, text, prefix, reply }) {
    const sender = m.sender
    const rows = () => read().filter((r) => mine(r, sender)).sort((a, b) => a.due - b.due)

    if (command === 'listingat') {
      const l = rows()
      if (!l.length) return reply('Kamu belum punya pengingat aktif.')
      return reply(`*▢ PENGINGATMU* (${l.length})\n\n` + l.map((r, i) => `${i + 1}. ${r.text.slice(0, 80)}\n   ⏰ ${formatWib(r.due)} (${remaining(r.due)} lagi)`).join('\n') + `\n\nHapus: ${prefix}delingat <nomor | all>`)
    }

    if (command === 'delingat') {
      const l = rows()
      if (!l.length) return reply('Kamu belum punya pengingat aktif.')
      const input = String(text || '').trim()
      if (/^(all|semua)$/i.test(input)) {
        const ids = new Set(l.map((r) => r.id))
        write(read().filter((r) => !ids.has(r.id)))
        return reply(`✅ ${l.length} pengingat dihapus.`)
      }
      const no = parseInt(input, 10)
      if (!no || no < 1 || no > l.length) return reply(`Contoh: ${prefix}delingat 1  (nomor dari ${prefix}listingat) atau ${prefix}delingat all`)
      write(read().filter((r) => r.id !== l[no - 1].id))
      return reply(`✅ Pengingat no. ${no} dihapus.`)
    }

    // ingatkan
    const tokens = String(text || '').trim().split(/\s+/).filter(Boolean)
    const now = Date.now()
    let dayOffset = 0
    if (/^besok$/i.test(tokens[0])) { dayOffset = 1; tokens.shift() } else if (/^lusa$/i.test(tokens[0])) { dayOffset = 2; tokens.shift() }
    if (/^jam$/i.test(tokens[0])) tokens.shift()
    let due = parseClock(tokens[0], dayOffset, now)
    if (due !== null) tokens.shift()
    else if (dayOffset === 0) { const span = parseSpan(tokens[0]); if (span !== null) { due = now + span; tokens.shift() } }
    if (due === null) return reply(`Contoh:\n${prefix}ingatkan 30m minum obat\n${prefix}ingatkan 14:30 meeting\n${prefix}ingatkan besok 08:00 olahraga\n${prefix}ingatkan 1h30m rapat`)
    if (due - now < MIN_MS) return reply('Waktunya terlalu dekat (minimal 10 detik).')
    if (due - now > MAX_MS) return reply('Waktunya terlalu jauh (maksimal 1 tahun).')
    const body = tokens.join(' ').trim() || String(m.quoted?.text || '').trim()
    if (!body) return reply(`Isi pengingatnya apa?\nContoh: ${prefix}ingatkan 30m minum obat\natau reply pesan lalu ketik ${prefix}ingatkan 30m`)
    if (rows().length >= MAX_PER_USER) return reply(`Pengingat aktifmu sudah ${MAX_PER_USER} (batas maksimal). Hapus dulu lewat ${prefix}delingat`)

    const all = read()
    all.push({ id: `${now.toString(36)}${Math.random().toString(36).slice(2, 6)}`, chat: m.chat, sender, text: body.slice(0, 500), due })
    write(all)
    return reply(`⏰ Siap! Aku ingatkan:\n"${body.slice(0, 200)}"\n\nPada *${formatWib(due)}* (${remaining(due)} lagi)`)
  }
}
