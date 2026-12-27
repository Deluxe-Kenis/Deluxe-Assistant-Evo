// cr: desain kartu = Cyien Zyie (base Haimiya) — disesuaikan untuk Haimiya MD
// Menu HTML bergaya neon (tanpa banner): panel Status Bot (EKG), carousel kategori, kupu-kupu.
// Warna kartu mengikuti TEMA yang bisa diganti owner lewat chat:  .menutema  (lihat plugins/owner/menutema.js)
//   config: menuTheme (nama tema) | menuCustom {a,b} | menuButterflies 0-6 | menuPerPage | menuCard 'neon'|'classic'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import os from 'os'
import config from './config.js'
import users from './users.js'
import loader from './loader.js'
import _m44 from './util.js'
const { greeting } = _m44
import cats from './hm/categories.js'
import _m45 from './thumb.js'
const { getThumb } = _m45
import _m46 from './neonmenu-card.js'
const { buildCardHTML, mixHex, shiftHex } = _m46

let sharp = null
try { sharp = require('sharp') } catch { /* tanpa sharp: tema auto tidak tersedia */ }

// ───────── Tema warna ─────────
// a/b = warna neon utama; page/c1/c2 = latar; fg = teks; mu/mu2 = teks redup
const T = (a, b, page, c1, c2, fg, mu, mu2, label) => ({ a, b, page, c1, c2, fg, mu, mu2, label })
const THEMES = {
  reze:    T('#4aa3ff', '#ff4d6d', '#050a14', '#0f2547', '#050b18', '#eef5ff', '#8da3c4', '#c3d4ee', 'Haimiya — azul marino + rojo sangre (predeterminado)'),
  neon:    T('#b44cff', '#ff3df2', '#07020f', '#2a1152', '#0d041b', '#f6eeff', '#a291bd', '#cdbbe6', 'Neón morado — como el diseño original'),
  crimson: T('#ff2e4d', '#ff8a5c', '#0d0204', '#3d0a14', '#14050a', '#fff0f2', '#bf8f98', '#ecc9cf', 'Crimson — rojo oscuro'),
  sakura:  T('#ff7eb6', '#ffb36b', '#14060d', '#4a1530', '#1b0710', '#fff0f6', '#c9a0b2', '#f0cfdd', 'Sakura — rosa + durazno'),
  emerald: T('#19e68c', '#18c8ff', '#03100c', '#0b3a2c', '#04140f', '#ecfff7', '#86b8a6', '#bfe6d6', 'Esmeralda — verde + cian'),
  sunset:  T('#ff8a3d', '#ff3d6e', '#120703', '#4a1d0a', '#1a0a05', '#fff4ec', '#c4a08a', '#efd0bd', 'Atardecer — naranja + rosa'),
  mono:    T('#e6e9f2', '#8f9bb3', '#08090c', '#232733', '#0d0e12', '#f4f6fb', '#8e95a6', '#c5cad6', 'Mono — gris elegante')
}
const DEFAULT_THEME = 'reze'
const HEX = /^#[0-9a-f]{6}$/i

// turunkan satu tema lengkap dari dua warna neon (dipakai tema 'custom' dan 'auto')
function derive(a, b) {
  return { a, b, page: mixHex(a, '#000000', 0.965), c1: mixHex(a, '#000000', 0.72), c2: mixHex(a, '#000000', 0.92),
    fg: mixHex(a, '#ffffff', 0.93), mu: mixHex(a, '#8a8a8a', 0.6), mu2: mixHex(a, '#ffffff', 0.72) }
}

// ───────── Warna: hsl + ambil warna dominan dari gambar ─────────
function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2
  let h = 0, s = 0
  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4
    h *= 60
  }
  return [h, s, l]
}
function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]
  const to = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0')
  return `#${to(r)}${to(g)}${to(b)}`
}
const HUE_SHIFTS = [0, 18, -18, 30, -30, 9, -9, 24, -24]

async function dominantFromImage(buf) {
  if (!sharp || !buf) return null
  try {
    const px = await sharp(buf).resize(24, 14, { fit: 'fill' }).removeAlpha().raw().toBuffer()
    const B = 24, acc = Array.from({ length: B }, () => ({ w: 0, r: 0, g: 0, b: 0 }))
    for (let i = 0; i + 2 < px.length; i += 3) {
      const [h, s] = rgbToHsl(px[i], px[i + 1], px[i + 2]), v = Math.max(px[i], px[i + 1], px[i + 2]) / 255
      if (s < 0.25 || v < 0.3) continue
      const w = s * v, k = Math.min(B - 1, Math.floor(h / (360 / B)))
      acc[k].w += w; acc[k].r += px[i] * w; acc[k].g += px[i + 1] * w; acc[k].b += px[i + 2] * w
    }
    const top = acc.filter((x) => x.w > 0).sort((x, y) => y.w - x.w)[0]
    if (!top) return null
    const [h] = rgbToHsl(Math.round(top.r / top.w), Math.round(top.g / top.w), Math.round(top.b / top.w))
    return { a: hslToHex(h, 0.95, 0.62), b: hslToHex(h + 50, 0.95, 0.64) }
  } catch { return null }
}

// nama tema aktif -> objek tema lengkap
async function resolveTheme(thumb) {
  const name = String(config.get('menuTheme') || DEFAULT_THEME).toLowerCase()
  if (name === 'custom') {
    const c = config.get('menuCustom') || {}
    if (HEX.test(c.a) && HEX.test(c.b)) return { name, ...derive(c.a, c.b) }
  }
  if (name === 'auto') {
    const d = await dominantFromImage(thumb)
    if (d) return { name, ...derive(d.a, d.b) }
  }
  return { name: THEMES[name] ? name : DEFAULT_THEME, ...(THEMES[name] || THEMES[DEFAULT_THEME]) }
}

// ───────── Status bot ─────────
const fmtUp = (sec) => {
  const x = Math.floor(sec), D = Math.floor(x / 86400), H = Math.floor((x % 86400) / 3600), M = Math.floor((x % 3600) / 60), S = x % 60
  return `${D ? `${D}d ` : ''}${H || D ? `${H}h ` : ''}${M}m ${S}s`
}
function wibClock() {
  try { return new Intl.DateTimeFormat('es-ES', { timeZone: config.get('timezone') || 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(new Date()) }
  catch { return new Date().toTimeString().slice(0, 8) }
}
const lvl = (pct, warn = 60, bad = 85) => (pct < warn ? 'g' : pct < bad ? 'y' : 'r')
const START_AT = Date.now() - Math.floor(process.uptime()) * 1000
function sinceLabel() {
  try {
    return new Intl.DateTimeFormat('es-ES', { timeZone: config.get('timezone') || 'Asia/Jakarta', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(START_AT)).replace(/\./g, ':')
  } catch { return '' }
}
function buildStatus(m, t0, userCount) {
  const raw = m && m.msg && m.msg.messageTimestamp
  const ts = Number(raw && raw.low !== undefined ? raw.low : raw || 0)
  let ping = ts ? Date.now() - ts * 1000 : NaN
  if (!Number.isFinite(ping) || ping < 0 || ping > 30000) ping = Date.now() - t0
  ping = Math.max(1, Math.round(ping))
  const level = ping < 300 ? 'g' : ping < 900 ? 'y' : 'r'
  const up = process.uptime()
  const total = os.totalmem(), rss = process.memoryUsage().rss
  const ramPct = Math.min(100, Math.round((rss / total) * 100))
  const cores = Math.max(1, (os.cpus() || []).length)
  const cpuPct = Math.min(100, Math.round((os.loadavg()[0] / cores) * 100))
  const mode = String(config.get('mode') || 'public') === 'self' ? 'Privado' : 'Público'
  return {
    ping, pingLabel: { g: 'Rápido', y: 'Normal', r: 'Lento' }[level], pingClass: level, beat: { g: '1.1s', y: '1.6s', r: '2.3s' }[level],
    pingPct: Math.max(6, Math.round(100 - ping / 12)),
    uptime: fmtUp(up), uptimeSec: Math.floor(up), since: sinceLabel(),
    ram: Math.round(rss / 1048576), ramPct, ramClass: lvl(ramPct, 55, 80), ramNote: `${ramPct}% de ${(total / 1073741824).toFixed(1)} GB`,
    cpuPct, cpuClass: lvl(cpuPct, 50, 80), cpuNote: `${cores} núcleos`,
    clock: wibClock(), extra: userCount ? `${userCount} usuarios` : '',
    info: [`Node ${process.version}`, os.platform(), `Modo ${mode}`]
  }
}

// ───────── Ikon kategori (kunci ikon vektor di neonmenu-card.js) ─────────
const ICON_OF = {
  tools: 'tools', game: 'game', rpg: 'game', fun: 'fun', cek: 'fun', primbon: 'fun', anime: 'fun', audio: 'fun',
  sticker: 'sticker', maker: 'maker', image: 'maker', canvas: 'maker', downloader: 'downloader', download: 'downloader',
  group: 'group', profil: 'group', info: 'info', main: 'info', islam: 'info', ai: 'ai', search: 'search', stalker: 'search',
  owner: 'owner', premium: 'crown', channel: 'globe', jpm: 'send', broadcast: 'send', call: 'phone', rich: 'spark', video: 'spark',
  dokumen: 'tools', panel: 'tools', store: 'other'
}
const iconKey = (cat) => ICON_OF[String(cat).toLowerCase()] || ICON_OF[cats.canon(cat)] || 'other'

// ───────── Kirim ─────────
// banner anime di atas kartu: foto menu (assets/thumbnail.jpg) diperkecil dengan ffmpeg supaya kartu tidak bengkak
function bannerUri(buf) {
  if (!buf || String(config.get('menuBanner')) === 'false') return ''
  let out = buf
  try {
    const small = require('child_process').execFileSync('ffmpeg', ['-v', 'error', '-i', 'pipe:0', '-vf', "scale='min(520,iw)':-2", '-frames:v', '1', '-q:v', '7', '-f', 'image2pipe', '-c:v', 'mjpeg', 'pipe:1'], { input: buf, maxBuffer: 4 * 1024 * 1024, timeout: 15000 })
    if (small.length) out = small
  } catch {}
  if (out.length > 60000) return '' // tanpa ffmpeg & gambar terlalu besar: lewati banner
  const mime = out[0] === 0x89 ? 'image/png' : out[0] === 0xff ? 'image/jpeg' : ''
  return mime ? `data:${mime};base64,${out.toString('base64')}` : ''
}

async function sendHtml(sock, m, html, label) {
  try { await require('./rich-rvo/richui.cjs').sendHtml(sock, m.chat, html, label); return true } catch (e) {
    console.log('[NEONMENU] sendHtml gagal, coba pengirim cadangan:', e.message)
  }
  try { await require('./richcard').sendHtmlCard(sock, m, html, label); return true } catch (e) {
    console.log('[NEONMENU] pengirim cadangan gagal:', e.message); return false
  }
}

async function send(ctx, sub) {
  const t0 = Date.now()
  const { sock, m, prefix, isOwner, isPremium } = ctx
  const { collect } = require('./richmenu')
  const botName = config.get('botName') || global.botName || 'Haimiya MD'

  const { groups, order } = collect(isOwner)
  if (!order.length) return false
  const key = String(sub || '').trim().toLowerCase()
  const openKey = order.find((c) => c.toLowerCase() === key) || ''

  const thumb = await getThumb().catch(() => null)
  const theme = await resolveTheme(thumb)

  const colorsOf = (i) => { const s = HUE_SHIFTS[i % HUE_SHIFTS.length]; return { a: shiftHex(theme.a, s), b: shiftHex(theme.b, s), hue: s } }
  // global.menuHomeCap (settings.js): batas fitur per kategori di kartu supaya HTML tidak terlalu berat untuk WhatsApp.
  // Kategori yang dipotong dapat tombol "+N lainnya" -> membuka kartu berisi SEMUA fitur kategori itu. 0 = tanpa batas.
  const rawCap = config.get('menuHomeCap')
  const homeCap = rawCap === undefined || rawCap === null || rawCap === '' ? 10 : Math.max(0, Number(rawCap) || 0)
  const catList = order.map((c, i) => {
    const all = groups.get(c)
    const capped = homeCap > 0 && c !== openKey && all.length > homeCap + 1
    const items = (capped ? all.slice(0, homeCap) : all).map((e) => {
      // butuh teks/media -> tap menjalankan .isi <perintah> (bot minta isinya dulu); selain itu tap = langsung jalan
      let kind = null
      try { kind = require('./pending').kindOf(loader.findPlugin(e.cmd)) } catch {}
      return { name: e.cmd, cmd: prefix + e.cmd, run: kind ? `${prefix}isi ${e.cmd}` : prefix + e.cmd, kind,
        aliases: (e.alias || []).map((a) => prefix + a), desc: e.desc || '', usage: '', owner: !!e.owner, group: !!e.group }
    })
    if (capped) items.push({ name: `+${all.length - homeCap} funciones más`, cmd: `${prefix}menu ${c}`, run: `${prefix}menu ${c}`, kind: null, more: true,
      aliases: [], desc: 'Toca para abrir todas las funciones de esta categoría', usage: '', owner: false, group: false })
    return { key: iconKey(c), id: c, label: cats.canon(c) === String(c).toLowerCase() ? cats.labelOf(c) : String(c).toUpperCase(),
      desc: cats.descOf(c), ...colorsOf(i), count: all.length, items }
  })
  // card memakai c.key untuk memilih kategori terbuka (id unik) dan c.iconKey untuk ikon vektor
  const cardCats = catList.map((c) => ({ ...c, key: c.id, iconKey: c.key }))
  const total = catList.reduce((a, c) => a + c.count, 0)
  const userCount = (() => { try { return users.list().length } catch { return 0 } })()
  const status = buildStatus(m, t0, userCount)
  const reg = (() => { try { return users.get([m.sender, ...(m.altIds || [])]) } catch { return null } })()
  const name = (reg && reg.name) || m.pushName || String(m.sender).split('@')[0]
  const devUrl = require('./devchannel').url()

  // pilihan tema di dalam kartu: semua tema siap pakai (+ tema aktif kalau auto/custom)
  const themeChoices = [
    ...(THEMES[theme.name] ? [] : [{ id: theme.name, label: theme.name, ...theme }]),
    ...Object.entries(THEMES).map(([id, t]) => ({ id, ...t }))
  ]
  const maxBytes = (Number(config.get('menuMaxKB')) || 300) * 1024
  const butterflies = config.get('menuButterflies') === undefined || config.get('menuButterflies') === '' ? 0 : Number(config.get('menuButterflies'))
  const banner = bannerUri(thumb)
  const make = (v) => buildCardHTML({
    banner,
    title: String(botName).toUpperCase(), subtitle: 'PANEL • SISTEMA DEL BOT',
    name, greeting: greeting(config.get('timezone')), isOwner: !!isOwner,
    roleLabel: isOwner ? 'Owner • Acceso total' : isPremium ? 'Miembro Premium' : 'Usuario',
    chips: [{ value: total, label: 'Funciones' }, { value: order.length, label: 'Categorías' }, { value: userCount || '-', label: 'Usuarios' }],
    quick: [{ label: 'Probar ping', run: `${prefix}ping`, icon: 'spark' }, { label: 'Todos los comandos', run: `${prefix}allmenu`, icon: 'other' }, { label: 'Owner', run: `${prefix}owner`, icon: 'crown' }],
    cats: cardCats, openKey, theme, themeId: theme.name, themes: themeChoices,
    js: config.get('menuJs') !== false && String(config.get('menuJs')) !== 'false', compact: v.compact,
    status, perPage: Number(config.get('menuPerPage')) || 5, butterflies,
    dev: { text: '📢 No olvides unirte al canal del Dev', url: devUrl },
    tip: 'Toca una función para ejecutarla al instante • TEXTO/MEDIA = el bot pide el contenido primero • tema: toca un círculo de color (permanente: #menutema <nombre>)',
    promo: config.get('menuPromo') || '',
    footer: `© ${botName} • Prefijo ${prefix} • ${config.get('credit') || 'Haimiya MD'}`
  })

  // coba dari yang terlengkap; terlalu besar -> ringkas (tanpa deskripsi)
  const variants = [{ compact: false }, { compact: true }]
  for (let i = 0; i < variants.length; i++) {
    // rapatkan spasi CSS & markup (isi kartu tetap sama; skrip dibiarkan utuh)
    const html = make(variants[i]).split(/(<script\b[\s\S]*?<\/script>)/).map((p) => p.startsWith('<script') ? p : p.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, ' ')).join('')
    const size = Buffer.byteLength(html)
    if (i < variants.length - 1 && size > maxBytes) { console.log(`[NEONMENU] ${Math.round(size / 1024)} KB > ${Math.round(maxBytes / 1024)} KB, coba versi lebih ringan`); continue }
    const ok = await sendHtml(sock, m, html, 'Menú Rich')
    console.log(`[NEONMENU] ${ok ? 'terkirim' : 'GAGAL'} ${Math.round(size / 1024)} KB tema=${theme.name} ping=${status.ping}ms`)
    if (ok) return true
  }
  return false
}


// Kartu STATUS saja (ping, uptime hidup, RAM, CPU) — dipakai .ping / .uptime / .status
async function sendStatus(ctx) {
  const t0 = Date.now()
  const { sock, m, prefix, isOwner, isPremium } = ctx
  const botName = config.get('botName') || global.botName || 'Haimiya MD'
  const thumb = await getThumb().catch(() => null)
  const theme = await resolveTheme(thumb)
  const userCount = (() => { try { return users.list().length } catch { return 0 } })()
  const status = buildStatus(m, t0, userCount)
  const reg = (() => { try { return users.get([m.sender, ...(m.altIds || [])]) } catch { return null } })()
  const name = (reg && reg.name) || m.pushName || String(m.sender).split('@')[0]
  const js = config.get('menuJs') !== false && String(config.get('menuJs')) !== 'false'
  const html = buildCardHTML({
    title: String(botName).toUpperCase(), subtitle: 'ESTADO • UPTIME • RENDIMIENTO',
    name, greeting: greeting(config.get('timezone')), isOwner: !!isOwner,
    roleLabel: isOwner ? 'Owner • Acceso total' : isPremium ? 'Miembro Premium' : 'Usuario',
    chips: [], cats: [], theme, themeId: theme.name, status, butterflies: 3, js,
    quick: [{ label: 'Menú', run: `${prefix}menu`, icon: 'other' }, { label: 'Ping de nuevo', run: `${prefix}ping`, icon: 'spark' }, { label: 'Owner', run: `${prefix}owner`, icon: 'crown' }],
    footer: `© ${botName} • Prefijo ${prefix} • ${config.get('credit') || 'Haimiya MD'}`
  })
  return sendHtml(sock, m, html, 'Estado del bot')
}

const _exports = { send, sendStatus, buildStatus, THEMES, DEFAULT_THEME, derive, HEX }

export default _exports
export { _exports as 'module.exports' }
