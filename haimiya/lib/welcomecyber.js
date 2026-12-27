// cr: haimiya md saca
// Kartu welcome "Cyber Card": avatar, nomor join, total anggota, jam & tanggal real-time, aturan grup.
// Digambar sendiri dengan @napi-rs/canvas (tanpa API luar). Semua teks bisa diatur per grup lewat
// .setwelcomecard (lib ini menyimpan pengaturan di database/welcome-card.json).
// Latar kustom: pakai gambar yang sama dengan .setwelcome / .setwelcomecard bg (lib/welcomeimg.js).
// Font: Poppins (OFL) di assets/fonts/poppins; kalau tidak ada, jatuh ke font sistem.
'use strict'
const fs = require('fs')
const path = require('path')

const STORE = path.join(__dirname, '..', 'database', 'welcome-card.json')
const FONT_DIR = path.join(__dirname, '..', 'assets', 'fonts', 'poppins')

const DEFAULTS = {
  enabled: false,
  title: 'WELCOME TO THE GROUP',
  rules: 'Selalu patuhi aturan grup, saling menghargai & aktif bersosialisasi!',
  quote: '',
  badge: 'OFFICIAL',
  system: 'VERIFIED • ENCRYPTED',
  accent: '#8b5cf6',
  tz: 'Asia/Jakarta'
}
const LIMITS = { title: 32, rules: 140, quote: 40, badge: 16, system: 36 }
const PRESETS = { ungu: '#8b5cf6', biru: '#3b82f6', cyan: '#06b6d4', hijau: '#22c55e', merah: '#ef4444', oranye: '#f97316', kuning: '#eab308', pink: '#ec4899', polos: '#5b8def', putih: '#9ca3af' }
const ZONES = { wib: 'Asia/Jakarta', wita: 'Asia/Makassar', wit: 'Asia/Jayapura' }
const ZONE_INFO = { 'Asia/Jakarta': ['WIB', 'GMT+7'], 'Asia/Makassar': ['WITA', 'GMT+8'], 'Asia/Jayapura': ['WIT', 'GMT+9'] }

// ───────────── pengaturan per grup ─────────────
function readAll() { try { return JSON.parse(fs.readFileSync(STORE, 'utf8')) || {} } catch { return {} } }
function get(jid) { return { ...DEFAULTS, ...(readAll()[jid] || {}) } }
function set(jid, patch) {
  const all = readAll()
  all[jid] = { ...(all[jid] || {}), ...patch }
  fs.mkdirSync(path.dirname(STORE), { recursive: true })
  const tmp = STORE + '.tmp'
  fs.writeFileSync(tmp, JSON.stringify(all, null, 1))
  fs.renameSync(tmp, STORE)
  return get(jid)
}
function reset(jid) {
  const all = readAll()
  const had = !!all[jid]
  delete all[jid]
  fs.mkdirSync(path.dirname(STORE), { recursive: true })
  fs.writeFileSync(STORE, JSON.stringify(all, null, 1))
  return had
}
const enabled = (jid) => !!readAll()[jid]?.enabled
function normColor(v) {
  const s = String(v || '').trim().toLowerCase()
  if (PRESETS[s]) return PRESETS[s]
  const m = s.match(/^#?([0-9a-f]{6})$/)
  return m ? '#' + m[1] : null
}

// ───────────── util gambar ─────────────
let fontsReady = null
function ensureFonts() {
  if (fontsReady) return fontsReady
  const { GlobalFonts } = require('@napi-rs/canvas')
  const reg = (file, alias, fallback) => {
    try {
      const f = path.join(FONT_DIR, file)
      if (fs.existsSync(f) && GlobalFonts.registerFromPath(f, alias)) return `"${alias}"`
    } catch {}
    return fallback
  }
  fontsReady = {
    r: reg('Poppins-Regular.ttf', 'HMP-R', 'sans-serif'),
    m: reg('Poppins-Medium.ttf', 'HMP-M', 'sans-serif'),
    b: reg('Poppins-Bold.ttf', 'HMP-B', 'sans-serif')
  }
  return fontsReady
}

const hexRgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255] }
const toHex = (r, g, b) => '#' + [r, g, b].map((x) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('')
const mix = (a, b, t) => { const A = hexRgb(a), B = hexRgb(b); return toHex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t) }
const rgba = (h, a) => { const [r, g, b] = hexRgb(h); return `rgba(${r},${g},${b},${a})` }

function clean(s, max) {
  let t = String(s ?? '').normalize('NFKC')
  t = t.replace(/[\p{Extended_Pictographic}\p{Cf}\p{Cc}\uFE0F\u200D]/gu, ' ').replace(/\s+/g, ' ').trim()
  if (max && t.length > max) t = t.slice(0, max - 1).trimEnd() + '…'
  return t
}
function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}
function fitText(ctx, text, family, weightPx, maxW, minPx = 12) {
  let px = weightPx
  ctx.font = `${px}px ${family}`
  while (px > minPx && ctx.measureText(text).width > maxW) { px -= 1; ctx.font = `${px}px ${family}` }
  let t = text
  while (t.length > 1 && ctx.measureText(t).width > maxW) t = t.slice(0, -1)
  return t === text ? text : t.trimEnd() + '…'
}
function wrap(ctx, text, maxW, maxLines) {
  const words = text.split(' '), lines = []
  let line = ''
  for (const w of words) {
    const test = line ? line + ' ' + w : w
    if (line && ctx.measureText(test).width > maxW) { lines.push(line); line = w } else line = test
  }
  if (line) lines.push(line)
  if (lines.length > maxLines) { lines.length = maxLines; lines[maxLines - 1] = lines[maxLines - 1].replace(/\s*\S*$/, '') + '…' }
  return lines
}
function seeded(str) { // PRNG kecil supaya bintang konsisten per grup
  let h = 1779033703 ^ str.length
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19) }
  return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296 }
}

// ikon vektor kecil (digambar di kotak size×size mulai dari (x,y))
const ICON = {
  crown(c, x, y, s) { c.beginPath(); c.moveTo(x, y + s * .78); c.lineTo(x, y + s * .28); c.lineTo(x + s * .26, y + s * .52); c.lineTo(x + s * .5, y + s * .12); c.lineTo(x + s * .74, y + s * .52); c.lineTo(x + s, y + s * .28); c.lineTo(x + s, y + s * .78); c.closePath(); c.fill(); c.fillRect(x, y + s * .84, s, s * .14) },
  users(c, x, y, s) { c.beginPath(); c.arc(x + s * .5, y + s * .3, s * .19, 0, 7); c.fill(); c.beginPath(); c.arc(x + s * .5, y + s * .98, s * .34, Math.PI, 0); c.fill(); c.beginPath(); c.arc(x + s * .86, y + s * .36, s * .13, 0, 7); c.fill(); c.beginPath(); c.arc(x + s * .86, y + s * .92, s * .2, Math.PI, 0); c.fill(); c.beginPath(); c.arc(x + s * .14, y + s * .36, s * .13, 0, 7); c.fill(); c.beginPath(); c.arc(x + s * .14, y + s * .92, s * .2, Math.PI, 0); c.fill() },
  clock(c, x, y, s) { c.lineWidth = s * .12; c.lineCap = 'round'; c.beginPath(); c.arc(x + s / 2, y + s / 2, s * .44, 0, 7); c.stroke(); c.beginPath(); c.moveTo(x + s / 2, y + s * .26); c.lineTo(x + s / 2, y + s / 2); c.lineTo(x + s * .7, y + s * .62); c.stroke() },
  calendar(c, x, y, s) { c.lineWidth = s * .1; c.lineCap = 'round'; rr(c, x + s * .06, y + s * .16, s * .88, s * .78, s * .12); c.stroke(); c.beginPath(); c.moveTo(x + s * .06, y + s * .4); c.lineTo(x + s * .94, y + s * .4); c.moveTo(x + s * .3, y + s * .06); c.lineTo(x + s * .3, y + s * .26); c.moveTo(x + s * .7, y + s * .06); c.lineTo(x + s * .7, y + s * .26); c.stroke(); for (const [i, j] of [[.3, .58], [.5, .58], [.7, .58], [.3, .76], [.5, .76]]) c.fillRect(x + s * i - s * .05, y + s * j - s * .05, s * .1, s * .1) },
  bolt(c, x, y, s) { c.beginPath(); c.moveTo(x + s * .6, y); c.lineTo(x + s * .1, y + s * .56); c.lineTo(x + s * .46, y + s * .56); c.lineTo(x + s * .36, y + s); c.lineTo(x + s * .9, y + s * .4); c.lineTo(x + s * .54, y + s * .4); c.closePath(); c.fill() },
  pin(c, x, y, s) { c.beginPath(); c.arc(x + s / 2, y + s * .38, s * .32, Math.PI * .85, Math.PI * .15); c.lineTo(x + s / 2, y + s); c.closePath(); c.fill(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(x + s / 2, y + s * .38, s * .12, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over' },
  spark(c, x, y, s) { const m = s / 2; c.beginPath(); c.moveTo(x + m, y); c.quadraticCurveTo(x + m, y + m, x + s, y + m); c.quadraticCurveTo(x + m, y + m, x + m, y + s); c.quadraticCurveTo(x + m, y + m, x, y + m); c.quadraticCurveTo(x + m, y + m, x + m, y); c.fill() }
}

// ───────────── waktu ─────────────
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
const DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
function nowIn(tz, at = new Date()) {
  let parts
  try {
    parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: 'numeric', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, weekday: 'short' }).formatToParts(at).map((p) => [p.type, p.value]))
  } catch { return nowIn('Asia/Jakarta', at) }
  const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday)
  const hh = parts.hour === '24' ? '00' : parts.hour
  const info = ZONE_INFO[tz] || [tz.split('/').pop().replace(/_/g, ' '), 'GMT']
  return { hh, mm: parts.minute, ss: parts.second, dd: parts.day, mon: MONTHS[Number(parts.month) - 1], yyyy: parts.year, day: DAYS[wd] || '', label: info[0], gmt: info[1], tz }
}

// ───────────── gambar ─────────────
async function loadAvatar(src) {
  const { loadImage } = require('@napi-rs/canvas')
  try {
    if (Buffer.isBuffer(src)) return await loadImage(src)
    if (/^https?:/i.test(src || '')) {
      const res = await fetch(src, { signal: AbortSignal.timeout(10000) })
      if (res.ok) return await loadImage(Buffer.from(await res.arrayBuffer()))
    } else if (src && fs.existsSync(src)) return await loadImage(fs.readFileSync(src))
  } catch {}
  return null
}

async function render(o) {
  const { createCanvas } = require('@napi-rs/canvas')
  const F = ensureFonts()
  const W = 1280, H = 680
  const cv = createCanvas(W, H), c = cv.getContext('2d')
  const ac = o.accent || DEFAULTS.accent
  const BG = '#09070f', PANEL = mix('#0b0912', ac, .07), BOX = mix('#0b0912', ac, .13), LINE = mix('#0b0912', ac, .3), LABEL = mix(ac, '#ffffff', .5), MUTED = '#8e89a6', CYAN = '#22d3ee'
  const t = nowIn(o.tz || DEFAULTS.tz, o.at)
  const sub = (s) => String(s || '').replace(/\{group\}/gi, o.groupName).replace(/\{count\}/gi, String(o.memberCount)).replace(/\{user\}/gi, o.username)

  // latar: gambar kustom grup (cover) atau langit berbintang
  c.fillStyle = BG; c.fillRect(0, 0, W, H)
  if (o.bg) {
    const k = Math.max(W / o.bg.width, H / o.bg.height), bw = o.bg.width * k, bh = o.bg.height * k
    c.drawImage(o.bg, (W - bw) / 2, (H - bh) / 2, bw, bh)
    c.fillStyle = 'rgba(6,4,12,.55)'; c.fillRect(0, 0, W, H)
  } else {
    const rnd = seeded(String(o.seed || 'haimiya'))
    for (let i = 0; i < 170; i++) {
      const x = rnd() * W, y = rnd() * H, r = rnd() * 1.5 + .3
      c.fillStyle = `rgba(255,255,255,${(rnd() * .6 + .15).toFixed(2)})`
      c.beginPath(); c.arc(x, y, r, 0, 7); c.fill()
    }
  }
  // siku sudut
  c.strokeStyle = '#cfd3dc'; c.lineWidth = 3; c.lineCap = 'butt'
  for (const [x, y, dx, dy] of [[14, 14, 1, 1], [W - 14, 14, -1, 1], [14, H - 14, 1, -1], [W - 14, H - 14, -1, -1]]) {
    c.beginPath(); c.moveTo(x, y + 30 * dy); c.lineTo(x, y); c.lineTo(x + 30 * dx, y); c.stroke()
  }

  // panel
  const PX = 38, PY = 38, PW = W - 76, PH = H - 76
  rr(c, PX, PY, PW, PH, 22); c.fillStyle = PANEL; c.fill()
  c.save(); rr(c, PX, PY, PW, PH, 22); c.clip()
  const g = c.createLinearGradient(PX, 0, PX + PW, 0)
  g.addColorStop(0, CYAN); g.addColorStop(.4, ac); g.addColorStop(.75, '#22c55e'); g.addColorStop(1, '#f59e0b')
  c.fillStyle = g; c.fillRect(PX, PY, PW, 7)
  c.restore()
  rr(c, PX + .5, PY + .5, PW - 1, PH - 1, 22); c.strokeStyle = LINE; c.lineWidth = 2; c.stroke()

  // ── kolom kiri ──
  const LX = 78, LW = 372, CX = LX + LW / 2
  const AY = 235, AR = 98
  c.beginPath(); c.arc(CX, AY, AR + 8, 0, 7); c.strokeStyle = ac; c.lineWidth = 3; c.stroke()
  c.save(); c.beginPath(); c.arc(CX, AY, AR, 0, 7); c.clip()
  if (o.avatar) c.drawImage(o.avatar, CX - AR, AY - AR, AR * 2, AR * 2)
  else {
    const ag = c.createLinearGradient(CX - AR, AY - AR, CX + AR, AY + AR); ag.addColorStop(0, mix(ac, '#ffffff', .15)); ag.addColorStop(1, mix(ac, '#000000', .55))
    c.fillStyle = ag; c.fillRect(CX - AR, AY - AR, AR * 2, AR * 2)
    c.fillStyle = '#fff'; c.font = `96px ${F.b}`; c.textAlign = 'center'; c.textBaseline = 'middle'
    c.fillText((clean(o.username).replace(/^[+\s]+/, '')[0] || '?').toUpperCase(), CX, AY + 4)
  }
  c.restore()
  // tag NEW!
  c.save(); c.translate(CX + 78, AY + 90); c.rotate(-.14)
  rr(c, -4, -18, 96, 36, 9); c.fillStyle = '#fbbf24'; c.fill()
  c.fillStyle = '#1b1204'; ICON.spark(c, 8, -8, 16)
  c.font = `15px ${F.b}`; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('NEW!', 30, 1)
  c.restore()
  // nama / nomor
  c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#fff'
  c.fillText(fitText(c, o.username, F.b, 32, LW - 10, 18), CX, 388)
  // badge
  const badge = `MEMBER KE-#${o.memberCount}` + (o.badge ? ` • ${o.badge}` : '')
  c.font = `15px ${F.b}`
  const bt = fitText(c, badge, F.b, 15, LW - 70, 11), bw = Math.min(LW, c.measureText(bt).width + 64)
  rr(c, CX - bw / 2, 410, bw, 38, 19); c.fillStyle = ac; c.fill()
  c.fillStyle = '#fff'; ICON.crown(c, CX - bw / 2 + 18, 421, 16)
  c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(bt, CX - bw / 2 + 42, 430)
  // kutipan
  const quote = clean(sub(o.quote), LIMITS.quote + 10)
  if (quote) {
    c.font = `15px ${F.m}`
    const qt = fitText(c, `"${quote}"`, F.m, 15, LW - 60, 11), qw = Math.min(LW - 40, c.measureText(qt).width + 40)
    rr(c, CX - qw / 2, 462, qw, 34, 10); c.fillStyle = BOX; c.fill(); c.strokeStyle = LINE; c.lineWidth = 1.5; c.stroke()
    c.fillStyle = '#d9d6e8'; c.textAlign = 'center'; c.fillText(qt, CX, 480)
  }
  // kotak sistem
  const SY = 530
  rr(c, LX, SY, LW, 78, 14); c.fillStyle = BOX; c.fill(); c.strokeStyle = LINE; c.lineWidth = 1.5; c.stroke()
  c.fillStyle = ac; ICON.bolt(c, LX + 20, SY + 27, 22)
  c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = '#fff'
  c.fillText(fitText(c, `${clean(o.botName, 18).toUpperCase()} SYSTEM`, F.b, 16, LW - 84, 11), LX + 58, SY + 36)
  c.fillStyle = MUTED
  c.fillText(fitText(c, `STATUS: ${clean(o.system, LIMITS.system).toUpperCase()}`, F.m, 12, LW - 84, 9), LX + 58, SY + 58)

  // ── kolom kanan ──
  const RX = 480, RW = W - 78 - RX
  // judul + jam
  c.font = `16px ${F.b}`
  const title = `[ ${clean(sub(o.title), LIMITS.title).toUpperCase()} ]`
  const tw = Math.min(RW - 200, c.measureText(title).width + 36)
  rr(c, RX, 66, tw, 42, 9); c.fillStyle = CYAN; c.fill()
  c.fillStyle = '#04141a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(fitText(c, title, F.b, 16, tw - 24, 11), RX + tw / 2, 88)
  const clockTxt = `${t.hh}:${t.mm}:${t.ss} ${t.label}`
  rr(c, W - 78 - 190, 66, 190, 42, 12); c.fillStyle = BOX; c.fill(); c.strokeStyle = LINE; c.lineWidth = 1.5; c.stroke()
  c.fillStyle = '#22c55e'; c.beginPath(); c.arc(W - 78 - 190 + 20, 87, 5, 0, 7); c.fill()
  c.strokeStyle = LABEL; c.fillStyle = LABEL; ICON.clock(c, W - 78 - 190 + 36, 77, 20)
  c.fillStyle = '#fff'; c.font = `15px ${F.b}`; c.textAlign = 'left'; c.fillText(clockTxt, W - 78 - 190 + 64, 88)
  // kotak grup
  rr(c, RX, 128, RW, 112, 16); c.fillStyle = BOX; c.fill(); c.strokeStyle = LINE; c.lineWidth = 1.5; c.stroke()
  c.fillStyle = LABEL; ICON.pin(c, RX + 24, 148, 16)
  c.font = `13px ${F.b}`; c.textBaseline = 'alphabetic'; c.fillText('SELAMAT BERGABUNG DI GRUP RESMI:', RX + 48, 161)
  c.fillStyle = '#fff'; c.fillText(fitText(c, clean(o.groupName, 70) || 'Grup', F.b, 42, RW - 48, 22), RX + 24, 214)
  // 4 kartu info
  const cw = (RW - 20) / 2, ch = 116
  const cards = [
    ['MEMBER KE- (JOIN)', `#${o.memberCount}`, 'Urutan Bergabung', 'crown'],
    ['TOTAL ANGGOTA', `${o.memberCount} Member`, 'Komunitas Grup', 'users'],
    ['WAKTU REALTIME', `${t.hh}:${t.mm} ${t.label}`, `${t.tz} (${t.gmt})`, 'clock'],
    ['TANGGAL RESMI', `${t.dd} ${t.mon} ${t.yyyy}`, t.day, 'calendar']
  ]
  cards.forEach((cd, i) => {
    const x = RX + (i % 2) * (cw + 20), y = 262 + Math.floor(i / 2) * (ch + 18)
    rr(c, x, y, cw, ch, 16); c.fillStyle = BOX; c.fill(); c.strokeStyle = LINE; c.lineWidth = 1.5; c.stroke()
    c.beginPath(); c.arc(x + 46, y + ch / 2, 27, 0, 7); c.fillStyle = ac; c.fill()
    c.fillStyle = '#fff'; c.strokeStyle = '#fff'; ICON[cd[3]](c, x + 46 - 13, y + ch / 2 - 13, 26)
    c.textAlign = 'left'; c.textBaseline = 'alphabetic'
    c.fillStyle = LABEL; c.font = `12px ${F.b}`; c.fillText(cd[0], x + 92, y + 34)
    c.fillStyle = '#fff'; c.fillText(fitText(c, cd[1], F.b, 29, cw - 108, 16), x + 92, y + 70)
    c.fillStyle = MUTED; c.font = `13px ${F.m}`; c.fillText(fitText(c, cd[2], F.m, 13, cw - 108, 10), x + 92, y + 94)
  })
  // aturan
  const RY = 262 + 2 * (ch + 18) + 4
  const rh = PY + PH - 30 - RY
  rr(c, RX, RY, RW, rh, 14); c.fillStyle = BOX; c.fill(); c.strokeStyle = LINE; c.lineWidth = 1.5; c.stroke()
  c.save(); rr(c, RX, RY, RW, rh, 14); c.clip(); c.fillStyle = ac; c.fillRect(RX, RY, 9, rh); c.restore()
  c.font = `17px ${F.b}`; c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'
  const rl = wrap(c, clean(sub(o.rules), LIMITS.rules + 10) || DEFAULTS.rules, RW - 70, 2)
  const lh = 24, y0 = RY + rh / 2 - ((rl.length - 1) * lh) / 2 + 6
  rl.forEach((l, i) => c.fillText(l, RX + 9 + (RW - 9) / 2, y0 + i * lh))
  return cv.encode('png')
}

async function build(sock, { groupJid, participant, ppUrl, username, groupName, memberCount }) {
  try {
    const cfg = get(groupJid)
    let avatar = null
    try { avatar = await loadAvatar(ppUrl || (sock && participant ? await sock.profilePictureUrl(participant, 'image') : '')) } catch {}
    let bg = null
    try { const f = require('./welcomeimg.js').get(groupJid); if (f) bg = await loadAvatar(f) } catch {}
    return await render({
      ...cfg, avatar, bg, seed: groupJid,
      username: clean(username, 28) || 'Member Baru',
      groupName: clean(groupName, 70) || 'Grup',
      memberCount: Number(memberCount) || 0,
      botName: global.botname || (global.config && global.config.botName) || 'Haimiya MD'
    })
  } catch (e) {
    console.log('[welcomecyber] gagal:', e.message)
    return null
  }
}

module.exports = { build, render, get, set, reset, enabled, normColor, DEFAULTS, LIMITS, PRESETS, ZONES, clean }
