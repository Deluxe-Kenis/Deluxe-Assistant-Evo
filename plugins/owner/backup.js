// Backup (owner) estilo Haimiya MD:
//   #backup [sini|telegram]       -> ZIP COMPLETO (todos los scripts + base de datos, sin node_modules/session/.git) al DM del owner / este chat / Telegram
//   #backup db [sini|telegram]    -> solo la base de datos (carpeta database/)
//   #getsc  [sini|telegram]       -> zip del script del bot (igual que full, sin node_modules, session, .git)
//   #autobackup on <horas> | off  -> backup COMPLETO automático periódico al DM del owner (se guarda y sigue tras reiniciar el bot)
// Sin dependencias extra: el zip se crea con zlib nativo de Node.
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import zlib from 'zlib'

const ROOT = path.join(__dirname, '..', '..')
const DB_DIR = path.join(ROOT, 'database')
const CFG = path.join(DB_DIR, 'autobackup.json')
const TMP = path.join(ROOT, '.tmp-backup')
const TG_MAX = 49 * 1024 * 1024

const DB_EXCLUDE = [/(^|\/)autobackup\.json$/, /\.(zip|log|tmp|bak)$/i, /(^|\/)trash(\/|$)/]
const SC_EXCLUDE = [/(^|\/)node_modules(\/|$)/, /(^|\/)\.git(\/|$)/, /(^|\/)session(\/|$)/, /(^|\/)\.tmp-backup(\/|$)/, /(^|\/)\.cache(\/|$)/, /(^|\/)\.npm(\/|$)/, /\.(zip|rar|7z|tar|gz|log|tmp|bak)$/i]

// ---------- zip writer (sin dependencias) ----------
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0 } return t })()
const crc32 = (buf) => { let c = 0xFFFFFFFF; for (let i = 0; i < buf.length; i++) c = CRC_T[(c ^ buf[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0 }
const dosTime = (d) => ({ time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date: ((Math.max(d.getFullYear(), 1980) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate() })

function walk(dir, base, excludes, out = []) {
  let list = []
  try { list = fs.readdirSync(dir, { withFileTypes: true }) } catch { return out }
  for (const e of list) {
    const abs = path.join(dir, e.name)
    const rel = path.relative(base, abs).split(path.sep).join('/')
    if (excludes.some((re) => re.test(rel))) continue
    if (e.isDirectory()) walk(abs, base, excludes, out)
    else if (e.isFile()) out.push({ abs, rel })
  }
  return out
}

function makeZip(zipPath, files) {
  const fd = fs.openSync(zipPath, 'w')
  const central = []
  let offset = 0
  const write = (b) => { fs.writeSync(fd, b); offset += b.length }
  try {
    for (const f of files) {
      let data
      try { data = fs.readFileSync(f.abs) } catch { continue }
      const st = fs.statSync(f.abs)
      const { time, date } = dosTime(st.mtime)
      const name = Buffer.from(f.rel, 'utf8')
      const comp = data.length ? zlib.deflateRawSync(data, { level: 6 }) : Buffer.alloc(0)
      const useDeflate = comp.length < data.length
      const body = useDeflate ? comp : data
      const crc = crc32(data)
      const method = useDeflate ? 8 : 0
      const lh = Buffer.alloc(30)
      lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x0800, 6); lh.writeUInt16LE(method, 8)
      lh.writeUInt16LE(time, 10); lh.writeUInt16LE(date, 12); lh.writeUInt32LE(crc, 14)
      lh.writeUInt32LE(body.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(name.length, 26); lh.writeUInt16LE(0, 28)
      const headerOffset = offset
      write(lh); write(name); write(body)
      central.push({ name, crc, method, time, date, csize: body.length, usize: data.length, headerOffset })
    }
    const cdStart = offset
    for (const c of central) {
      const h = Buffer.alloc(46)
      h.writeUInt32LE(0x02014b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(20, 6); h.writeUInt16LE(0x0800, 8); h.writeUInt16LE(c.method, 10)
      h.writeUInt16LE(c.time, 12); h.writeUInt16LE(c.date, 14); h.writeUInt32LE(c.crc, 16); h.writeUInt32LE(c.csize, 20); h.writeUInt32LE(c.usize, 24)
      h.writeUInt16LE(c.name.length, 28); h.writeUInt32LE(c.headerOffset, 42)
      write(h); write(c.name)
    }
    const cdSize = offset - cdStart
    const end = Buffer.alloc(22)
    end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(central.length, 8); end.writeUInt16LE(central.length, 10)
    end.writeUInt32LE(cdSize, 12); end.writeUInt32LE(cdStart, 16)
    write(end)
  } finally { fs.closeSync(fd) }
  return central.length
}

// ---------- helpers ----------
const stamp = () => new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Jakarta' }).replace(/[: ]/g, '-')
const mb = (n) => (n / 1048576).toFixed(2)
const ownerJid = () => `${String([].concat(global.owner || [])[0] || '').replace(/\D/g, '')}@s.whatsapp.net`

function build(kind) {
  fs.mkdirSync(TMP, { recursive: true })
  const prefix = kind === 'full' ? 'full' : kind === 'sc' ? 'script' : 'database'
  const name = `${prefix}-backup-${stamp()}.zip`
  const zipPath = path.join(TMP, name)
  const files = kind === 'db' ? walk(DB_DIR, ROOT, DB_EXCLUDE) : walk(ROOT, ROOT, SC_EXCLUDE)
  if (!files.length) throw new Error('No hay archivos para respaldar')
  const n = makeZip(zipPath, files)
  return { zipPath, name, count: n, size: fs.statSync(zipPath).size }
}
const cleanup = (p) => setTimeout(() => { try { fs.unlinkSync(p) } catch {} }, 60000)

async function sendTelegram(zipPath, name, caption) {
  const token = global.telegramToken
  const chatId = [].concat(global.ownerTelegram || [])[0]
  if (!token || !chatId) throw new Error('telegramToken / ownerTelegram no están configurados en settings.js')
  const st = fs.statSync(zipPath)
  if (st.size > TG_MAX) throw new Error(`El tamaño ${mb(st.size)} MB supera el límite de subida del bot de Telegram`)
  const form = new FormData()
  form.append('chat_id', String(chatId))
  form.append('caption', caption)
  form.append('document', new Blob([fs.readFileSync(zipPath)], { type: 'application/zip' }), name)
  const res = await fetch(`https://api.telegram.org/bot${token}/sendDocument`, { method: 'POST', body: form })
  const j = await res.json().catch(() => ({}))
  if (!j.ok) throw new Error(j.description || `HTTP ${res.status}`)
}

// ---------- auto backup ----------
const loadCfg = () => { try { return JSON.parse(fs.readFileSync(CFG, 'utf8')) } catch { return { enabled: false, interval: null } } }
const saveCfg = (c) => { try { fs.mkdirSync(DB_DIR, { recursive: true }); fs.writeFileSync(CFG, JSON.stringify(c, null, 2)) } catch {} }
const state = (global.__rezeAutoBackup = global.__rezeAutoBackup || { timer: null, sock: null })

async function runAuto(sock) {
  let b
  try {
    b = build('full')
    await sock.sendMessage(ownerJid(), { document: fs.readFileSync(b.zipPath), mimetype: 'application/zip', fileName: b.name, caption: `📦 *Auto Backup Full*\nArchivo: ${b.name}\nTamaño: ${mb(b.size)} MB` })
  } catch (e) { console.error('[autobackup]', e.message) } finally { if (b) cleanup(b.zipPath) }
}
function startAuto(sock, hours, immediate) {
  if (state.timer) clearInterval(state.timer)
  state.sock = sock
  state.timer = setInterval(() => runAuto(state.sock), hours * 3600 * 1000)
  if (state.timer.unref) state.timer.unref()
  if (immediate) runAuto(sock)
}

export default {
  name: 'backup',
  alias: ['getsc', 'autobackup'],
  category: 'owner',
  owner: true,
  platform: 'whatsapp',
  desc: 'Backup completo en zip del bot (backup, getsc, autobackup)',

  // se llama en cada socket nuevo -> el auto backup sigue tras reiniciar
  init(sock) {
    state.sock = sock
    const c = loadCfg()
    if (c.enabled && c.interval > 0) startAuto(sock, c.interval, false)
  },

  async run({ sock, m, command, args, reply, prefix }) {
    if (command === 'autobackup') {
      const a = (args[0] || '').toLowerCase()
      if (a === 'off') {
        if (state.timer) clearInterval(state.timer)
        state.timer = null
        saveCfg({ enabled: false, interval: null, lastUpdated: new Date().toISOString() })
        return reply('❌ Auto backup desactivado.')
      }
      if (a === 'on') {
        const h = parseFloat(args[1])
        if (!(h > 0)) return reply(`Indica el intervalo en horas.\nEjemplo: ${prefix}autobackup on 6`)
        saveCfg({ enabled: true, interval: h, lastUpdated: new Date().toISOString() })
        startAuto(sock, h, true)
        return reply(`✅ Auto backup activo cada ${h} horas. El primer backup se está enviando al DM del owner.`)
      }
      const c = loadCfg()
      return reply(`📊 *Estado del Auto Backup*\n\nEstado: ${c.enabled ? 'ON' : 'OFF'}\nIntervalo: ${c.interval ? c.interval + ' horas' : 'Inactivo'}\n\n${prefix}autobackup on [horas]\n${prefix}autobackup off`)
    }

    const dbOnly = ['db', 'database'].includes((args[0] || '').toLowerCase())
    const kind = command === 'getsc' ? 'sc' : dbOnly ? 'db' : 'full'
    const target = (args[dbOnly ? 1 : 0] || '').toLowerCase()
    const label = kind === 'sc' ? 'Script' : kind === 'db' ? 'Base de datos' : 'Completo'
    await reply(`⏳ Creando backup ${label.toLowerCase()}...`)
    let b
    try {
      b = build(kind)
      const caption = `📦 *Backup ${label}*\nArchivo: ${b.name}\nCantidad de archivos: ${b.count}\nTamaño: ${mb(b.size)} MB`
      if (['telegram', 'tele', 'tg'].includes(target)) {
        await sendTelegram(b.zipPath, b.name, caption)
        return reply(`✅ Backup ${label.toLowerCase()} (${mb(b.size)} MB) enviado a Telegram.`)
      }
      const here = ['sini', 'disini', 'here', 'chatini'].includes(target)
      const to = here ? m.chat : ownerJid()
      await sock.sendMessage(to, { document: fs.readFileSync(b.zipPath), mimetype: 'application/zip', fileName: b.name, caption }, { quoted: m.msg })
      if (!here && m.chat !== to) await reply(`✅ Backup ${label.toLowerCase()} (${mb(b.size)} MB) enviado al DM del owner.\nUsa *${prefix}${command} sini* para enviarlo a este chat.`)
    } catch (e) {
      await reply(`❌ Falló el backup: ${e.message}`)
    } finally { if (b) cleanup(b.zipPath) }
  }
}
