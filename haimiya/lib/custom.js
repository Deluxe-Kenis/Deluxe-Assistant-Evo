// lib/custom.js — CUSTOM BOT LEWAT CHAT (ganti nama & teks tanpa buka settings.js)
//
//  • Nilai yang diubah lewat `.custom` disimpan di database/custom.json
//  • Saat bot start, settings.js memanggil apply() di baris paling bawah → nilai custom menimpa settings.js
//  • Saat dipakai lewat chat, perubahan langsung berlaku (tanpa restart) di sebagian besar tampilan
//  • `.custom reset <nama|semua>` mengembalikan ke nilai awal di settings.js
'use strict'

const fs = require('fs')
const path = require('path')

const FILE = path.join(__dirname, '..', 'database', 'custom.json')
const g = global

// ── penyimpanan ────────────────────────────────────────────────────────────
function load() {
  try {
    const j = JSON.parse(fs.readFileSync(FILE, 'utf8'))
    return j && typeof j === 'object' && j.v && typeof j.v === 'object' ? j : { v: {} }
  } catch {
    return { v: {} }
  }
}
function save(db) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true })
  const tmp = FILE + '.tmp'
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2))
  fs.renameSync(tmp, FILE)
}

// nilai awal dari settings.js (diambil sekali per proses, sebelum custom diterapkan) → dipakai untuk reset
const ORIG = {}
let captured = false

const ensureObj = (name) => { if (!g[name] || typeof g[name] !== 'object') g[name] = {}; return g[name] }
const ensureMess = () => {
  const m = ensureObj('mess')
  m.error = m.error || {}
  m.only = m.only || {}
  return m
}

// ── daftar pengaturan ──────────────────────────────────────────────────────
// get()   : nilai sekarang        apply(v): tulis ke global.*
// multi   : boleh beberapa baris   max: panjang maksimal
const ITEMS = [
  {
    id: 2, key: 'bot', label: 'Nama bot', group: 'Nama', max: 40,
    desc: 'tampil di menu, header, dan banyak balasan',
    example: 'Luna Bot',
    get: () => g.botname,
    apply: (v) => { g.botname = v; g.namebot = v; g.namaBot = v; g.nameSaluran = v; g.wm = v }
  },
  {
    id: 3, key: 'owner', label: 'Nama owner', group: 'Nama', max: 40,
    desc: 'nama pemilik bot (tampil di menu & .owner)',
    example: 'Fauzan',
    get: () => g.ownername,
    apply: (v) => { g.ownername = v; g.namaOwner = v; g.creator = v }
  },
  {
    id: 4, key: 'pack', label: 'Nama pack stiker', group: 'Nama', max: 40,
    desc: 'nama pack di stiker buatan bot',
    example: 'Luna Stiker',
    get: () => g.packname,
    apply: (v) => { g.packname = v; ensureObj('stickerPack').packname = v }
  },
  {
    id: 5, key: 'author', label: 'Author stiker', group: 'Nama', max: 40,
    desc: 'nama author di stiker',
    example: 'Fauzan',
    get: () => g.author,
    apply: (v) => { g.author = v; ensureObj('stickerPack').author = v }
  },
  {
    id: 6, key: 'footer', label: 'Footer', group: 'Nama', max: 80,
    desc: 'teks kecil di bawah pesan bertombol',
    example: 'By Luna Bot',
    get: () => g.footer,
    apply: (v) => { g.footer = v }
  },
  {
    id: 7, key: 'credit', label: 'Credit menu', group: 'Nama', max: 40,
    desc: 'baris "Credit" di header menu + watermark kartu ASCII (default KurezaMD)',
    example: 'Fauzan',
    get: () => g.credit,
    apply: (v) => { g.credit = v }
  },
  {
    id: 8, key: 'promo', label: 'Teks bawah menu', group: 'Teks & link', max: 400, multi: true, allowEmpty: true,
    desc: 'promo/teks paling bawah di menu (ketik off untuk menghapus)',
    example: 'Sewa bot murah, chat owner',
    get: () => g.menuPromo,
    apply: (v) => { g.menuPromo = v }
  },
  {
    id: 9, key: 'saluran', label: 'Link saluran', group: 'Teks & link', max: 200, url: true,
    desc: 'link saluran WhatsApp',
    example: 'https://whatsapp.com/channel/xxxx',
    get: () => g.saluran,
    apply: (v) => { g.saluran = v }
  },
  {
    id: 10, key: 'grup', label: 'Link grup', group: 'Teks & link', max: 200, url: true,
    desc: 'link grup WhatsApp bot',
    example: 'https://chat.whatsapp.com/xxxx',
    get: () => g.wagc,
    apply: (v) => { g.wagc = v }
  },
  {
    id: 11, key: 'ig', label: 'Instagram', group: 'Teks & link', max: 60,
    desc: 'username Instagram (tanpa @)',
    example: 'lunabot',
    get: () => g.ig,
    apply: (v) => { g.ig = v.replace(/^@/, '') }
  },
  {
    id: 12, key: 'tele', label: 'Telegram', group: 'Teks & link', max: 60,
    desc: 'username Telegram',
    example: 'lunabot',
    get: () => g.tele,
    apply: (v) => { g.tele = v.replace(/^@/, '') }
  },
  {
    id: 13, key: 'chname', label: 'Nama channel', group: 'Teks & link', max: 60,
    desc: 'nama di label "Diteruskan dari ..."',
    example: 'Luna Bot',
    get: () => g.channeln,
    apply: (v) => { g.channeln = v }
  },
  {
    id: 14, key: 'ai', label: 'Kepribadian AI', group: 'Teks & link', max: 800, multi: true,
    desc: 'instruksi/persona untuk fitur .ai',
    example: 'Kamu adalah Luna, asisten yang ramah dan lucu.',
    get: () => (g.ai && g.ai.system) || '',
    apply: (v) => { ensureObj('ai').system = v }
  },
  // ---- gambar & media ----
  {
    id: 15, key: 'thumb', label: 'Foto menu (thumbnail)', group: 'Gambar & media', media: 'image', url: true, max: 300,
    desc: 'foto di menu & kartu bot. Kirim foto dengan caption, atau reply foto, atau pakai link',
    example: 'https://link-foto.jpg',
    get: () => g.thumbnail,
    apply: (v) => { g.thumbnail = v }
  },
  {
    id: 16, key: 'reply', label: 'Foto reply', group: 'Gambar & media', media: 'image', url: true, max: 300,
    desc: 'foto kecil di balasan (reply palsu bot)',
    example: 'https://link-foto.jpg',
    get: () => g.fotoreply,
    apply: (v) => { g.fotoreply = v; delete g.fotoreplyThumb }
  },
  {
    id: 17, key: 'gif', label: 'GIF/video menu', group: 'Gambar & media', media: 'video', url: true, allowEmpty: true, max: 300,
    desc: 'GIF/video di menu. Reply video atau pakai link .mp4 (off = matikan)',
    example: 'https://link-video.mp4',
    get: () => g.thumbnailvid,
    apply: (v) => { g.thumbnailvid = v; g.thumbnailGif = !!v }
  },
  {
    id: 18, key: 'audio', label: 'Audio menu', group: 'Gambar & media', media: 'audio', url: true, allowEmpty: true, max: 300,
    desc: 'audio yang dikirim di bawah menu. Reply audio atau pakai link (off = tanpa audio)',
    example: 'https://link-audio.mp3',
    get: () => g.menuAudio,
    apply: (v) => { g.menuAudio = v; g.menuWithAudio = !!v }
  },
  // ---- pesan bot (submenu `.custom pesan`) ----
  { id: 0, key: 'pesan-error', label: 'Pesan error', group: 'Pesan', max: 300, multi: true, desc: 'balasan saat fitur error', example: 'Yah, lagi error. Coba lagi nanti ya.', get: () => ensureMess().error.fitur, apply: (v) => { ensureMess().error.fitur = v } },
  { id: 0, key: 'pesan-grup', label: 'Pesan khusus grup', group: 'Pesan', max: 300, multi: true, desc: 'saat fitur grup dipakai di chat pribadi', example: 'Fitur ini cuma bisa di grup.', get: () => ensureMess().only.group, apply: (v) => { ensureMess().only.group = v } },
  { id: 0, key: 'pesan-admin', label: 'Pesan khusus admin', group: 'Pesan', max: 300, multi: true, desc: 'saat bukan admin pakai fitur admin', example: 'Fitur ini khusus admin grup.', get: () => ensureMess().only.admin, apply: (v) => { ensureMess().only.admin = v } },
  { id: 0, key: 'pesan-botadmin', label: 'Pesan bot belum admin', group: 'Pesan', max: 300, multi: true, desc: 'saat bot belum jadi admin', example: 'Jadikan bot admin dulu ya.', get: () => ensureMess().only.badmin, apply: (v) => { ensureMess().only.badmin = v } },
  { id: 0, key: 'pesan-owner', label: 'Pesan khusus owner', group: 'Pesan', max: 300, multi: true, desc: 'saat bukan owner pakai fitur owner', example: 'Fitur ini hanya untuk owner.', get: () => ensureMess().only.owner, apply: (v) => { ensureMess().only.owner = v } }
]

const byKey = (k) => ITEMS.find((i) => i.key === k)
const ALIAS = {
  nama: 'bot', name: 'bot', namabot: 'bot', botname: 'bot',
  namaowner: 'owner', ownername: 'owner',
  packname: 'pack', stiker: 'pack', stikerpack: 'pack',
  kredit: 'credit', credits: 'credit',
  promosi: 'promo', menupromo: 'promo',
  channel: 'saluran', ch: 'saluran', wagc: 'grup', gc: 'grup', group: 'grup',
  instagram: 'ig', telegram: 'tele', tg: 'tele',
  channelname: 'chname', namachannel: 'chname',
  persona: 'ai', kepribadian: 'ai',
  foto: 'thumb', gambar: 'thumb', thumbnail: 'thumb', fotomenu: 'thumb', fotoreply: 'reply', balasan: 'reply',
  video: 'gif', thumbgif: 'gif', musik: 'audio', lagu: 'audio', suara: 'audio',
  error: 'pesan-error', eror: 'pesan-error', msgerror: 'pesan-error',
  msggrup: 'pesan-grup', msgadmin: 'pesan-admin', msgbotadmin: 'pesan-botadmin', msgowner: 'pesan-owner'
}

function find(token) {
  const t = String(token || '').trim().toLowerCase()
  if (!t) return null
  if (/^\d+$/.test(t)) return Number(t) > 0 ? ITEMS.find((i) => i.id === Number(t)) || null : null
  return byKey(ALIAS[t] || t) || null
}

// ── terapkan ke global (dan objek config bila sudah dimuat) ────────────────
function syncConfig() {
  try {
    const cfg = require('../config')
    if (!cfg || typeof cfg !== 'object') return
    cfg.botName = String(g.botname || cfg.botName || '')
    cfg.ownerName = String(g.ownername || cfg.ownerName || '')
    cfg.footer = g.footer || ''
    cfg.stickerPack = g.packname || g.botname || cfg.stickerPack
    cfg.stickerAuthor = String(g.author || cfg.stickerAuthor || '').replace(/\s+/g, ' ').trim()
    cfg.newsletter = { jid: g.channel || '', name: g.channeln || '' }
    cfg.links = {
      ...(cfg.links || {}),
      tg: g.tele ? `t.me/${String(g.tele).replace(/^@/, '')}` : '',
      ig: g.ig ? `instagram.com/${String(g.ig).replace(/^@/, '')}` : '',
      channel: g.saluran || '',
      group: g.wagc || ''
    }
    if (cfg.mess) {
      Object.assign(cfg.mess.error || (cfg.mess.error = {}), ensureMess().error)
      Object.assign(cfg.mess.only || (cfg.mess.only = {}), ensureMess().only)
    }
    if (cfg.ai) cfg.ai.system = (g.ai && g.ai.system) || cfg.ai.system
  } catch {}
  try { require('./thumb').reset() } catch {}
}

function capture() {
  if (captured) return
  captured = true
  for (const it of ITEMS) {
    try { ORIG[it.key] = it.get() } catch { ORIG[it.key] = undefined }
  }
}

// dipanggil dari baris terakhir settings.js
function apply() {
  capture()
  const db = load()
  for (const it of ITEMS) {
    const v = db.v[it.key]
    if (typeof v === 'string') {
      try { it.apply(v) } catch (e) { console.log('[custom] gagal menerapkan', it.key, e.message) }
    }
  }
}

// ── operasi ────────────────────────────────────────────────────────────────
function clean(it, raw) {
  let v = String(raw ?? '').replace(/\r/g, '').trim()
  if (!it.multi) v = v.replace(/\s*\n+\s*/g, ' ')
  if (it.allowEmpty && /^(off|mati|hapus|kosong|none|-)$/i.test(v)) return ''
  if (!v) return null
  if (it.url && !/^https?:\/\//i.test(v)) return null
  return v.slice(0, it.max || 200)
}

function setValue(it, raw) {
  capture()
  const v = clean(it, raw)
  if (v === null) return { ok: false, reason: it.url ? 'Link harus diawali https://' : 'Isinya kosong.' }
  const db = load()
  db.v[it.key] = v
  save(db)
  it.apply(v)
  syncConfig()
  return { ok: true, value: v }
}


// ── media (foto/GIF/audio dikirim lewat chat) ──────────────────────────────
const MEDIA_MAX = { image: 8 * 1024 * 1024, video: 14 * 1024 * 1024, audio: 15 * 1024 * 1024 }
function extOf(kind, buf, mime) {
  const m = String(mime || '').toLowerCase()
  const head = buf.slice(0, 12)
  if (kind === 'image') {
    if (head[0] === 0x89 && head[1] === 0x50) return 'png'
    if (head.slice(0, 4).toString('latin1') === 'RIFF' && head.slice(8, 12).toString('latin1') === 'WEBP') return 'webp'
    if (head.slice(0, 3).toString('latin1') === 'GIF') return 'gif'
    return 'jpg'
  }
  if (kind === 'video') return head.slice(0, 3).toString('latin1') === 'GIF' ? 'gif' : 'mp4'
  if (/ogg|opus/.test(m)) return 'ogg'
  if (/mp4|m4a|aac/.test(m)) return 'm4a'
  if (/wav/.test(m)) return 'wav'
  return 'mp3'
}
function setMedia(it, buf, mime) {
  capture()
  if (!it.media) return { ok: false, reason: 'Item ini bukan media.' }
  if (!Buffer.isBuffer(buf) || !buf.length) return { ok: false, reason: 'File kosong / gagal diunduh.' }
  const max = MEDIA_MAX[it.media]
  if (buf.length > max) return { ok: false, reason: `File terlalu besar (maks ${Math.round(max / 1048576)} MB).` }
  const dir = path.join(__dirname, '..', 'media')
  fs.mkdirSync(dir, { recursive: true })
  const base = `custom-${it.key}`
  try { for (const f of fs.readdirSync(dir)) if (f.startsWith(base + '.')) fs.unlinkSync(path.join(dir, f)) } catch {}
  const name = `${base}.${extOf(it.media, buf, mime)}`
  fs.writeFileSync(path.join(dir, name), buf)
  const v = './media/' + name
  const db = load()
  db.v[it.key] = v
  save(db)
  it.apply(v)
  syncConfig()
  return { ok: true, value: v }
}

function resetKey(it) {
  capture()
  const db = load()
  const had = Object.prototype.hasOwnProperty.call(db.v, it.key)
  delete db.v[it.key]
  save(db)
  if (it.media) {
    try {
      const dir = path.join(__dirname, '..', 'media')
      for (const f of fs.readdirSync(dir)) if (f.startsWith(`custom-${it.key}.`)) fs.unlinkSync(path.join(dir, f))
    } catch {}
  }
  if (ORIG[it.key] !== undefined) it.apply(String(ORIG[it.key]))
  syncConfig()
  return had
}

const isCustomized = (it) => typeof load().v[it.key] === 'string'

// "ganti nama" sekaligus: ganti nama bot, dan turunannya hanya kalau isinya masih memuat nama lama
function renameBot(newName) {
  capture()
  const name = clean(byKey('bot'), newName)
  if (name === null) return { ok: false, reason: 'Nama kosong.' }
  const old = String(g.botname || '')
  const changed = []
  const swap = (v) => (old ? String(v || '').split(old).join(name) : String(v || ''))
  setValue(byKey('bot'), name); changed.push('bot')
  for (const key of ['pack', 'author', 'footer', 'chname', 'ai']) {
    const it = byKey(key)
    const cur = String(it.get() || '')
    if (old && cur.includes(old)) {
      const nv = swap(cur)
      if (setValue(it, nv).ok) changed.push(key)
    }
  }
  return { ok: true, name, changed }
}

function renameOwner(newName) {
  capture()
  const name = clean(byKey('owner'), newName)
  if (name === null) return { ok: false, reason: 'Nama kosong.' }
  const old = String(g.ownername || '')
  const changed = []
  setValue(byKey('owner'), name); changed.push('owner')
  for (const key of ['credit', 'pesan-error']) {
    const it = byKey(key)
    const cur = String(it.get() || '')
    if (old && cur.includes(old)) {
      if (setValue(it, cur.split(old).join(name)).ok) changed.push(key)
    }
  }
  return { ok: true, name, changed }
}

// ── tampilan teks ──────────────────────────────────────────────────────────
const short = (v, n = 34) => {
  const s = String(v ?? '').replace(/\s+/g, ' ').trim()
  if (!s) return '(kosong)'
  return s.length > n ? s.slice(0, n - 1) + '…' : s
}
const LABEL = { bot: 'bot', owner: 'owner', pack: 'pack', author: 'author', footer: 'footer', chname: 'channel', ai: 'AI', credit: 'credit', 'pesan-error': 'pesan error' }

function menu(p = '.') {
  const row = (it) => `${String(it.id).padStart(2, ' ')}. *${it.key}* — ${short(it.get())}${isCustomized(it) ? ' ✎' : ''}`
  const groups = {}
  for (const it of ITEMS.filter((i) => i.id)) (groups[it.group] ||= []).push(it)
  const lines = [
    '⚙️ *CUSTOM BOT*',
    'Ganti nama & teks bot langsung dari chat, tanpa buka file.',
    '',
    `*Cara:* ${p}custom <nomor/nama> <isi baru>`,
    `*Contoh:* ${p}custom 2 Luna Bot`,
    '',
    '*1. semua* — ganti nama bot + owner + stiker + footer sekaligus',
    `   ${p}custom semua Luna Bot`,
    ''
  ]
  for (const [grp, list] of Object.entries(groups)) {
    lines.push(`*${grp}*`)
    lines.push(...list.map(row))
    lines.push('')
  }
  lines.push(`19. *pesan* — ganti pesan error / khusus grup / admin / owner`)
  lines.push('')
  lines.push(`Lihat satu item: ${p}custom <nomor>`)
  lines.push(`Kembalikan: ${p}custom reset <nomor/nama/semua>`)
  lines.push('✎ = sudah kamu ubah lewat menu ini')
  lines.push('')
  lines.push(`*Cara ganti gambar:* kirim foto dengan caption ${p}custom thumb, atau reply foto/video/audio lalu ketik ${p}custom <thumb/reply/gif/audio>. Bisa juga pakai link.`)
  lines.push(`Tampilan menu: ${p}setmenu`)
  lines.push('')
  lines.push(`📖 Tutorial rename lengkap (termasuk ganti nama di seluruh isi script): ${p}custom tutor`)
  return lines.join('\n')
}

function pesanMenu(p = '.') {
  const list = ITEMS.filter((i) => i.group === 'Pesan')
  return [
    '💬 *PESAN BOT*',
    '',
    ...list.map((it) => `• *${it.key}* — ${short(it.get(), 44)}${isCustomized(it) ? ' ✎' : ''}`),
    '',
    `Cara: ${p}custom <nama> <isi baru>`,
    `Contoh: ${p}custom pesan-admin Fitur ini khusus admin ya.`
  ].join('\n')
}


function tutor(p = '.') {
  return [
    '📖 *TUTORIAL RENAME BOT*',
    '',
    '*Level 1 — dari chat (paling gampang)*',
    `${p}custom semua Luna Bot`,
    '→ ganti nama bot + owner + stiker + footer sekaligus, langsung jalan.',
    `Satu-satu: ${p}custom bot / owner / pack / author / footer / credit`,
    '',
    '*Level 2 — lewat file*',
    'Edit bagian "1. IDENTITAS" di settings.js, simpan, restart.',
    `Pernah pakai ${p}custom? Jalankan dulu ${p}custom reset semua (kalau tidak, nilai .custom yang menang).`,
    '',
    '*Level 3 — ganti nama di seluruh isi script*',
    'Jalankan di console panel / terminal:',
    '1) Cek dulu (tidak mengubah apa pun):',
    'node scripts/rename-all.js "Haimiya MD" "Luna Bot"',
    '2) Terapkan:',
    'node scripts/rename-all.js "Haimiya MD" "Luna Bot" --apply',
    '3) Restart bot. Salah? batalkan:',
    'node scripts/rename-all.js --restore',
    '',
    'Aman: ada cadangan, cek sintaks, nama file tidak berubah.',
    'Tambah --short Luna untuk ikut mengganti kata "Haimiya" yang berdiri sendiri.',
    '',
    '*Gambar & audio*',
    `Foto + caption ${p}custom thumb · reply video ${p}custom gif · reply audio ${p}custom audio`,
    '',
    'Panduan lengkap: file TUTORIAL_RENAME.md'
  ].join('\n')
}

function detail(it, p = '.') {
  return [
    `⚙️ *${it.label}* (${it.key})`,
    `Sekarang: ${it.multi ? '\n' + (String(it.get() || '').trim() || '(kosong)') : short(it.get(), 80)}${isCustomized(it) ? ' ✎' : ''}`,
    '',
    it.desc ? `_${it.desc}_` : '',
    it.media ? `Ganti: ${it.media === 'image' ? 'kirim foto dengan caption' : 'reply ' + (it.media === 'video' ? 'video' : 'audio') + ' lalu ketik'} ${p}custom ${it.key}\n   atau pakai link: ${p}custom ${it.key} ${it.example}` : `Ganti: ${p}custom ${it.key} ${it.example}`,
    `Kembalikan: ${p}custom reset ${it.key}`
  ].filter((x) => x !== '').join('\n')
}

// ── pintu masuk dari plugin ────────────────────────────────────────────────
function run(text, p = '.') {
  const raw = String(text || '').replace(/\r/g, '').trim()
  if (!raw) return menu(p)

  const m = raw.match(/^(\S+)([\s\S]*)$/)
  const head = m[1].toLowerCase()
  const rest = m[2].replace(/^[ \t]+/, '').trim()

  if (['tutor', 'tutorial', 'cara', 'bantuan', 'panduan'].includes(head)) return tutor(p)
  if (head === 'pesan' || head === 'pesanbot' || head === '19') return pesanMenu(p)

  if (head === 'reset') {
    if (!rest) return `Pakai: ${p}custom reset <nomor/nama/semua>`
    if (/^(semua|all|1)$/i.test(rest)) {
      let n = 0
      for (const it of ITEMS) if (resetKey(it)) n++
      return n ? `✅ ${n} pengaturan dikembalikan ke nilai awal (settings.js).` : 'Belum ada yang kamu ubah lewat menu ini.'
    }
    const it = find(rest)
    if (!it) return `Item "${rest}" tidak ditemukan. Ketik ${p}custom untuk lihat daftar.`
    return resetKey(it)
      ? `✅ *${it.label}* dikembalikan: ${short(it.get(), 80)}`
      : `*${it.label}* belum pernah kamu ubah lewat menu.`
  }

  if (head === 'semua' || head === 'all' || head === '1') {
    if (!rest) return `Pakai: ${p}custom semua <nama baru>\nContoh: ${p}custom semua Luna Bot\n\nIni mengganti nama bot, nama owner, pack & author stiker, footer, dan nama channel sekaligus.`
    const a = renameBot(rest)
    if (!a.ok) return `❌ ${a.reason}`
    const b = renameOwner(rest)
    const names = [...new Set([...a.changed, ...(b.ok ? b.changed : [])])]
    return `✅ Semua nama diganti jadi *${a.name}*\n\nYang berubah: ${names.map((k) => LABEL[k] || k).join(', ')}.\n\nKetik ${p}menu untuk cek. Kalau ada tampilan yang masih nama lama, restart bot (${p}restart).`
  }

  const it = find(head)
  if (!it) return `Item "${m[1]}" tidak ditemukan.\nKetik ${p}custom untuk lihat daftar.`

  if (!rest) return detail(it, p)

  // nama bot / owner: turunannya ikut disesuaikan otomatis
  if (it.key === 'bot') {
    const r = renameBot(rest)
    if (!r.ok) return `❌ ${r.reason}`
    const extra = r.changed.filter((k) => k !== 'bot').map((k) => LABEL[k] || k)
    return `✅ Nama bot sekarang *${r.name}*${extra.length ? `\nIkut disesuaikan: ${extra.join(', ')}` : ''}\n\nKetik ${p}menu untuk cek.`
  }
  if (it.key === 'owner') {
    const r = renameOwner(rest)
    if (!r.ok) return `❌ ${r.reason}`
    const extra = r.changed.filter((k) => k !== 'owner').map((k) => LABEL[k] || k)
    return `✅ Nama owner sekarang *${r.name}*${extra.length ? `\nIkut disesuaikan: ${extra.join(', ')}` : ''}`
  }

  const r = setValue(it, rest)
  if (!r.ok) return `❌ ${r.reason}\n\n${detail(it, p)}`
  return `✅ *${it.label}* diganti${r.value === '' ? ' (dikosongkan)' : `:\n${short(r.value, 200)}`}`
}

module.exports = { apply, run, menu, find, setValue, setMedia, resetKey, renameBot, renameOwner, ITEMS, FILE }
