// Jadwal & notif grup (diport dari reze): notif sholat (adzan), pengingat makan/tidur,
// ulang tahun member, notif grup dibuka/ditutup/promote/demote.
// Data di database/notif.json. Satu interval global (20 detik), memakai socket terbaru (global.mainSock).
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'

const FILE = path.join(__dirname, '..', '..', 'database', 'notif.json')
const ASSET_DIR = path.join(__dirname, '..', '..', 'assets', 'adzan')
const DEFAULT_AUDIO = 'https://files.catbox.moe/z2bj5s.mp3'
const BASE = 'https://api.myquran.com/v2/sholat'
const MAIN_PRAYERS = ['subuh', 'dzuhur', 'ashar', 'maghrib', 'isya']
const ALL_PRAYERS = ['imsak', 'subuh', 'terbit', 'dhuha', 'dzuhur', 'ashar', 'maghrib', 'isya']
const TITLE = {
  imsak: '🌙 *WAKTU IMSAK*', subuh: '🌅 *WAKTU SUBUH*', terbit: '🌄 *WAKTU TERBIT*', dhuha: '☀️ *WAKTU DHUHA*',
  dzuhur: '🕌 *WAKTU DZUHUR*', ashar: '🌤️ *WAKTU ASHAR*', maghrib: '🌇 *WAKTU MAGHRIB*', isya: '🌃 *WAKTU ISYA*'
}

let db = null
function load() {
  if (db) return db
  try { db = JSON.parse(fs.readFileSync(FILE, 'utf8')) } catch { db = {} }
  if (!db || typeof db !== 'object') db = {}
  db.sholat = { on: false, city: { id: '1301', nama: 'KOTA JAKARTA' }, audio: true, close: false, minutes: 5, ...(db.sholat || {}) }
  db.groups = db.groups || {}
  db.reminders = db.reminders || {}
  db.ultah = db.ultah || {}
  db.sent = db.sent || {}
  db.reopen = Array.isArray(db.reopen) ? db.reopen : []
  return db
}
function save() {
  load()
  fs.mkdirSync(path.dirname(FILE), { recursive: true })
  fs.writeFileSync(FILE + '.tmp', JSON.stringify(db, null, 2))
  fs.renameSync(FILE + '.tmp', FILE)
}

const num = (jid) => String(jid || '').split('@')[0].split(':')[0].replace(/\D/g, '')
const isAdmin = (p) => p?.admin === 'admin' || p?.admin === 'superadmin'
const idsOf = (p) => [p?.id, p?.lid, p?.jid, p?.phoneNumber].filter(Boolean).map(num)

// ── waktu ──
function nowIn(tz = 'Asia/Jakarta') {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date()).map((x) => [x.type, x.value]))
  return { date: `${p.year}-${p.month}-${p.day}`, hm: `${p.hour}:${p.minute}`, d: Number(p.day), mo: Number(p.month), y: Number(p.year) }
}
// "22.00, 7:30,23" -> ['22:00','07:30','23:00'] (unik, terurut); jam tidak valid dibuang
function parseTimes(input) {
  const out = new Set()
  for (const raw of String(input || '').split(/[,;\s]+/)) {
    const m = raw.trim().match(/^(\d{1,2})(?:[.:](\d{2}))?$/)
    if (!m) continue
    const h = Number(m[1]), mi = Number(m[2] || 0)
    if (h > 23 || mi > 59) continue
    out.add(`${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}`)
  }
  return [...out].sort()
}
function tzOfRegion(daerah) {
  const d = String(daerah || '').toUpperCase()
  if (/MALUKU|PAPUA/.test(d)) return 'Asia/Jayapura'
  if (/SULAWESI|BALI|NUSA TENGGARA|KALIMANTAN (SELATAN|TIMUR|UTARA)/.test(d)) return 'Asia/Makassar'
  return 'Asia/Jakarta'
}

// ── API jadwal sholat (myquran) ──
async function getJson(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(12000) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}
async function searchCity(q) {
  const j = await getJson(`${BASE}/kota/cari/${encodeURIComponent(q)}`)
  return j?.status && Array.isArray(j.data) ? j.data : []
}
let schedCache = null // { date, cityId, times, tz }
let schedFail = 0     // waktu gagal terakhir (ms), supaya tidak menembak API terus
async function todaySchedule(force = false) {
  const city = load().sholat.city
  const today = nowIn('Asia/Jakarta')
  if (!force && schedCache && schedCache.date === today.date && schedCache.cityId === city.id) return schedCache
  if (!force && Date.now() - schedFail < 10 * 60e3) return null
  try {
    const [y, mo, d] = today.date.split('-')
    const j = await getJson(`${BASE}/jadwal/${city.id}/${y}/${mo}/${d}`)
    if (!j?.status || !j.data) throw new Error('data kosong')
    const src = j.data.jadwal || j.data
    const times = {}
    for (const k of ALL_PRAYERS) if (/^\d{1,2}:\d{2}$/.test(src[k] || '')) times[k] = src[k].padStart(5, '0')
    schedCache = { date: today.date, cityId: city.id, times, tz: tzOfRegion(j.data.daerah), daerah: j.data.daerah || '' }
    schedFail = 0
    return schedCache
  } catch (e) {
    schedFail = Date.now()
    console.error('[notif:sholat] gagal ambil jadwal:', e.message)
    return null
  }
}

// ── data grup ──
const gcfg = (chat) => (load().groups[chat] ||= {})
const sholatEnabled = (chat) => gcfg(chat).sholat !== false // default ikut, kecuali grup mematikan
function setGroup(chat, patch) { Object.assign(gcfg(chat), patch); save() }

// ── pengingat makan / tidur ──
const remId = (kind, chat, jid) => `${kind}|${chat}|${num(jid)}`
const getReminder = (kind, chat, jid) => load().reminders[remId(kind, chat, jid)] || null
function setReminder(kind, chat, jid, patch) {
  const id = remId(kind, chat, jid)
  const r = (load().reminders[id] ||= { kind, chat, jid: `${num(jid)}@s.whatsapp.net`, times: [], menu: '', on: true, last: '' })
  Object.assign(r, patch)
  save()
  return r
}
function mealLabel(hm) {
  const h = Number(hm.split(':')[0])
  if (h < 10) return 'sarapan'
  if (h < 15) return 'makan siang'
  if (h < 18) return 'makan sore'
  return 'makan malam'
}

// ── ulang tahun ──
function setBirthday(jid, d, mo, y) { load().ultah[num(jid)] = { d, m: mo, ...(y ? { y } : {}) }; save() }
function delBirthday(jid) { const ok = !!load().ultah[num(jid)]; delete load().ultah[num(jid)]; save(); return ok }
function upcoming(nums, limit = 10) {
  const now = nowIn()
  const today = Date.UTC(now.y, now.mo - 1, now.d)
  const rows = []
  for (const n of nums) {
    const b = load().ultah[n]
    if (!b) continue
    let t = Date.UTC(now.y, b.m - 1, b.d)
    if (t < today) t = Date.UTC(now.y + 1, b.m - 1, b.d)
    rows.push({ n, d: b.d, m: b.m, y: b.y, left: Math.round((t - today) / 864e5), year: new Date(t).getUTCFullYear() })
  }
  return rows.sort((a, b) => a.left - b.left).slice(0, limit)
}

// ── kirim ──
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let queue = Promise.resolve()
const enqueue = (fn) => { queue = queue.then(fn).catch((e) => console.error('[notif]', e.message)); return queue }

async function sendPrayer(sock, prayer, hm, tz) {
  const cfg = load().sholat
  let groups
  try { groups = Object.keys(await sock.groupFetchAllParticipating()) } catch (e) { return console.error('[notif:sholat] gagal ambil grup:', e.message) }
  const main = MAIN_PRAYERS.includes(prayer)
  const closing = cfg.close && main
  const text = `${TITLE[prayer]}\n\n🕒 *${hm}*\n📍 *${cfg.city.nama}*${closing ? `\n\n_Grup ditutup ${cfg.minutes} menit untuk sholat_` : ''}`
  const img = path.join(ASSET_DIR, `${prayer}.jpg`)
  const hasImg = main && fs.existsSync(img)
  for (const chat of groups) {
    if (!sholatEnabled(chat)) continue
    try {
      if (cfg.audio && main) await sock.sendMessage(chat, { audio: { url: cfg.audioUrl || DEFAULT_AUDIO }, mimetype: 'audio/mpeg', ptt: false }).catch((e) => console.error('[notif:adzan]', chat, e.message))
      await sock.sendMessage(chat, hasImg ? { image: fs.readFileSync(img), caption: text } : { text })
      if (closing) {
        const meta = await sock.groupMetadata(chat).catch(() => null)
        const me = new Set([sock.user?.id, sock.user?.lid].filter(Boolean).map(num))
        const botAdmin = meta && meta.participants.some((p) => isAdmin(p) && idsOf(p).some((x) => me.has(x)))
        if (botAdmin && !meta.announce) {
          await sock.groupSettingUpdate(chat, 'announcement')
          load().reopen.push({ chat, at: Date.now() + cfg.minutes * 60e3 })
          save()
        }
      }
    } catch (e) { console.error('[notif:sholat]', chat, e.message) }
    await sleep(500)
  }
}

async function tickReopen(sock) {
  const list = load().reopen
  if (!list.length) return
  const due = list.filter((x) => x.at <= Date.now())
  if (!due.length) return
  db.reopen = list.filter((x) => x.at > Date.now())
  save()
  for (const { chat } of due) {
    try {
      await sock.groupSettingUpdate(chat, 'not_announcement')
      await sock.sendMessage(chat, { text: '🔓 Grup dibuka kembali. Selamat beraktivitas!' })
    } catch (e) { console.error('[notif:reopen]', chat, e.message) }
    await sleep(500)
  }
}

async function tickSholat(sock) {
  const cfg = load().sholat
  if (!cfg.on) return
  const s = await todaySchedule()
  if (!s) return
  const now = nowIn(s.tz)
  for (const [prayer, hm] of Object.entries(s.times)) {
    if (hm !== now.hm) continue
    const key = `sholat|${now.date}|${prayer}`
    if (load().sent[key]) continue
    db.sent[key] = 1
    pruneSent(now.date)
    save()
    enqueue(() => sendPrayer(sock, prayer, hm, s.tz))
  }
}

async function tickReminders(sock) {
  const now = nowIn()
  for (const r of Object.values(load().reminders)) {
    if (!r.on || !r.times.includes(now.hm) || r.last === `${now.date} ${now.hm}`) continue
    r.last = `${now.date} ${now.hm}`
    save()
    const text = r.kind === 'tidur'
      ? `😴 *PENGINGAT TIDUR*\n\n@${num(r.jid)} sudah jam *${now.hm}*, waktunya istirahat. Selamat tidur!`
      : `🍽️ *PENGINGAT MAKAN*\n\n@${num(r.jid)} sudah jam *${now.hm}*, waktunya ${mealLabel(now.hm)}!${r.menu ? `\n\nMenu: _${r.menu}_` : ''}`
    enqueue(async () => { await sock.sendMessage(r.chat, { text, mentions: [r.jid] }) })
  }
}

async function tickUltah(sock) {
  const now = nowIn()
  if (now.hm !== '07:00') return
  const key = `ultah|${now.date}`
  if (load().sent[key]) return
  const chats = Object.entries(load().groups).filter(([, g]) => g.ultah).map(([c]) => c)
  db.sent[key] = 1
  pruneSent(now.date)
  save()
  for (const chat of chats) {
    enqueue(async () => {
      const meta = await sock.groupMetadata(chat).catch(() => null)
      if (!meta) return
      const hits = []
      for (const p of meta.participants) {
        const n = idsOf(p).map((x) => ({ x, b: load().ultah[x] })).find((e) => e.b)
        if (n && n.b.d === now.d && n.b.m === now.mo) hits.push({ jid: p.phoneNumber || p.id, age: n.b.y ? now.y - n.b.y : 0 })
      }
      if (!hits.length) return
      const rows = hits.map((h) => `🎂 @${num(h.jid)}${h.age > 0 ? ` (${h.age} th)` : ''}`)
      await sock.sendMessage(chat, { text: `🎉 *SELAMAT ULANG TAHUN!*\n\n${rows.join('\n')}\n\nSemoga panjang umur, sehat, dan bahagia selalu!`, mentions: hits.map((h) => h.jid.includes('@') ? h.jid : `${h.jid}@s.whatsapp.net`) })
    })
  }
}

function pruneSent(today) { for (const k of Object.keys(db.sent)) if (!k.includes(today)) delete db.sent[k] }

let interval = null
function startScheduler() {
  if (interval) return
  interval = setInterval(() => {
    const sock = global.mainSock
    if (!sock || sock.platform === 'telegram') return
    for (const t of [tickReopen, tickSholat, tickReminders, tickUltah]) t(sock).catch((e) => console.error('[notif:tick]', e.message))
  }, 20000)
  interval.unref?.()
}

// ── notif event grup ──
async function onGroupUpdate(sock, updates) {
  const botNums = [sock.user?.id, sock.user?.lid].filter(Boolean).map(num)
  for (const u of updates || []) {
    if (typeof u.announce !== 'boolean' || !u.id) continue
    const g = load().groups[u.id]
    if (!g || !(u.announce ? g.close : g.open)) continue
    if (u.author && botNums.includes(num(u.author))) continue // dibuka/ditutup bot sendiri (jadwal) sudah punya pesan
    const by = u.author ? `\nOleh: @${num(u.author)}` : ''
    await sock.sendMessage(u.id, { text: u.announce ? `🔒 *GRUP DITUTUP*\nSekarang hanya admin yang bisa mengirim pesan.${by}` : `🔓 *GRUP DIBUKA*\nSemua member bisa mengirim pesan.${by}`, mentions: u.author ? [u.author] : [] }).catch(() => {})
  }
}
async function onParticipants(sock, ev) {
  const { id, action, author } = ev || {}
  if (!id || !['promote', 'demote'].includes(action)) return
  const g = load().groups[id]
  if (!g || !g[action]) return
  const people = (ev.participants || []).map((p) => (typeof p === 'string' ? p : p.phoneNumber || p.id)).filter(Boolean)
  if (!people.length) return
  const icon = action === 'promote' ? '👑' : '⬇️'
  const verb = action === 'promote' ? 'dijadikan admin' : 'bukan admin lagi'
  const by = author ? `\nOleh: @${num(author)}` : ''
  await sock.sendMessage(id, { text: `${icon} ${people.map((j) => '@' + num(j)).join(', ')} ${verb}.${by}`, mentions: [...people, ...(author ? [author] : [])] }).catch(() => {})
}
function attach(sock) {
  if (!sock?.ev) return
  if (sock.__notifGu) sock.ev.off('groups.update', sock.__notifGu)
  if (sock.__notifGp) sock.ev.off('group-participants.update', sock.__notifGp)
  sock.__notifGu = (u) => { onGroupUpdate(sock, u).catch((e) => console.error('[notif]', e.message)) }
  sock.__notifGp = (ev) => { onParticipants(sock, ev).catch((e) => console.error('[notif]', e.message)) }
  sock.ev.on('groups.update', sock.__notifGu)
  sock.ev.on('group-participants.update', sock.__notifGp)
}

const _exports = {
  load, save, num, nowIn, parseTimes, searchCity, todaySchedule, gcfg, sholatEnabled, setGroup,
  getReminder, setReminder, mealLabel, setBirthday, delBirthday, upcoming,
  startScheduler, attach, DEFAULT_AUDIO, _ticks: { tickSholat, tickReminders, tickUltah, tickReopen }
}

export default _exports
export { _exports as 'module.exports' }
