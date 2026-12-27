// Alquiler del bot por grupo — portado de Haimiya AI (addsewagc / renewsewagc / ceksewagc / listsewagc / delsewagc / sewa / setsewa).
// Datos: database/sewa.json  [{ jid, name, expired (ms | null), permanent, addedBy, addedAt, warnedDays, expiredNotified }]
//
// Owner:   #addsewa <días|permanen>  (en el grupo)   #addsewa <enlace grupo> <días|permanen>
//          #renewsewa [días]  /  #renewsewa <enlace> <días>      #delsewa <id|enlace>      #listsewa
//          #setsewa on|off | harga <1|3|6|12|permanen> <monto> | anticulik on|off | bebas (este grupo exento de alquiler)
// Usuario: #sewa (info y precios)   #ceksewa (estado del alquiler de este grupo)
//
// Funcionamiento:
//   - #setsewa on  -> los grupos sin alquiler no son atendidos (el owner siempre pasa). Se comprueba en handler.js mediante gate().
//   - Revisión cada 1 minuto: aviso cuando quedan <= 3 días; al vencer el bot se despide y sale del grupo (se borra el registro).
//   - #setsewa anticulik on -> si un no-owner añade el bot a un grupo sin alquiler, el bot sale solo.
//   - Por defecto: sistema OFF (global.sewaSystem en settings.js), así los grupos antiguos no quedan bloqueados hasta que el owner lo active.
// La compra de alquiler (#buysewa, pago manual configurable) está en plugins/owner/sewapay.js
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import config from '../../lib/config.js'

const FILE = path.join(__dirname, '..', '..', 'database', 'sewa.json')
const DAY = 24 * 60 * 60 * 1000
const GROUP_LINK = /chat\.whatsapp\.com\/([0-9A-Za-z]+)/i
const GROUP_JID = /^[\d-]+@g\.us$/
const PERM = ['permanen', 'permanent', 'perm', 'lifetime', 'selamanya']
const EXEMPT = new Set(['sewa', 'ceksewa', 'ceksewagc', 'owner', 'buysewa', 'bayar', 'batalsewa']) // buysewa/bayar/batalsewa = compra de alquiler (plugins/owner/sewapay.js)
const DEFAULT_PRICE = { bulan1: 10000, bulan3: 25000, bulan6: 45000, bulan12: 80000, permanen: 150000 }

// ───────── datos ─────────
function read() {
  try { const a = JSON.parse(fs.readFileSync(FILE, 'utf8')); return Array.isArray(a) ? a : [] } catch { return [] }
}
function write(list) {
  fs.mkdirSync(path.dirname(FILE), { recursive: true })
  const tmp = FILE + '.tmp'
  fs.writeFileSync(tmp, JSON.stringify(list, null, 2))
  fs.renameSync(tmp, FILE)
}
const find = (jid) => read().find((v) => v.jid === jid)
const isPerm = (r) => !!r && (r.permanent === true || r.expired === null || r.expired === undefined)
const isActive = (r) => !!r && (isPerm(r) || r.expired > Date.now())

const systemOn = () => String(config.get('sewaSystem')).toLowerCase() === 'true'
const antiCulikOn = () => String(config.get('sewaAntiCulik')).toLowerCase() === 'true'
const freeGroups = () => [].concat(config.get('sewaFreeGroups') || [])
const isFree = (jid) => freeGroups().includes(jid)
const price = () => ({ ...DEFAULT_PRICE, ...(config.get('sewaHarga') || {}) })
const rupiah = (n) => 'Rp ' + new Intl.NumberFormat('id-ID').format(Number(n) || 0)
const tz = () => config.get('timezone') || global.timezone || 'Asia/Jakarta'
const fmtDate = (ms) => new Date(ms).toLocaleString('es-ES', { timeZone: tz(), day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
const ownerNum = () => String((config.get('ownerContact') || [].concat(config.get('owner') || [])[0] || '')).replace(/\D/g, '')
const botName = () => config.get('botName') || global.botName || 'Bot'

// "30" / "30d" / "30hari" = días, "1b" / "1bulan" = 30 días, "permanen" = null
function parseDuration(tok) {
  const t = String(tok || '').toLowerCase().trim()
  if (PERM.includes(t)) return { permanent: true, days: 0 }
  const m = t.match(/^(\d{1,4})(d|h|hari|b|bln|bulan)?$/)
  if (!m) return null
  const n = Number(m[1])
  if (!n) return null
  const days = /^(b|bln|bulan)$/.test(m[2] || '') ? n * 30 : n
  return { permanent: false, days }
}

async function resolveGroup(sock, tok) {
  if (GROUP_JID.test(tok)) {
    const meta = await sock.groupMetadata(tok).catch(() => null)
    return { jid: tok, name: meta?.subject || '' }
  }
  const code = String(tok || '').match(GROUP_LINK)?.[1]
  if (!code) return null
  const info = await sock.groupGetInviteInfo(code)
  return { jid: info.id, name: info.subject || '' }
}

// añadir / prorrogar. Permanente tiene prioridad sobre la duración.
function activate(jid, name, dur, by) {
  const list = read()
  const now = Date.now()
  let rec = list.find((v) => v.jid === jid)
  const existed = !!rec
  if (!rec) { rec = { jid, addedAt: now, addedBy: by }; list.push(rec) }
  if (name) rec.name = name
  if (dur.permanent || rec.permanent === true) { rec.permanent = true; rec.expired = null }
  else {
    const base = rec.expired > now ? rec.expired : now
    rec.expired = base + dur.days * DAY
    rec.permanent = false
  }
  rec.lastRenewed = now
  rec.warnedDays = undefined
  rec.expiredNotified = false
  write(list)
  return { rec, existed }
}

const successText = (name, rec, label) =>
  `✅ *ALQUILER ACTIVO*\n\n👥 *Grupo:* ${name || rec.jid}\n⏱️ *Duración:* ${label}\n📅 *Vence:* ${isPerm(rec) ? 'Para siempre ♾️ (sin límite de tiempo)' : fmtDate(rec.expired)}\n\nGracias por alquilar *${botName()}*. Escribe menu para ver las funciones.`

// ───────── control de acceso (llamado por handler.js) ─────────
const deniedAt = new Map()
function known(command) {
  try { return require('../../lib/loader').getEntries().some((e) => e.cmd === command || (e.alias || []).includes(command)) } catch { return true }
}
// true = comando bloqueado (ya respondido)
async function gate(sock, m, command, prefix) {
  if (!systemOn() || !m.isGroup) return false
  if (EXEMPT.has(command) || isFree(m.chat) || isActive(find(m.chat))) return false
  if (!known(command)) return false
  const last = deniedAt.get(m.chat) || 0
  if (Date.now() - last > 30000) {
    deniedAt.set(m.chat, Date.now())
    const owner = ownerNum()
    await sock.sendMessage(m.chat, {
      text: `\`⌜ ᴀᴄᴄᴇss ᴅᴇɴɪᴇᴅ ⌟\`\n> ◦  sᴛᴀᴛᴜs : _*este grupo no está registrado en alquiler*_\n> ◦  ɪɴғᴏ : los comandos del bot están desactivados en este grupo\n> ◦  sᴏʟᴜᴄɪóɴ : *escribe ${prefix}sewa para ver precios${owner ? ', o contacta a wa.me/' + owner : ''}*`
    }, { quoted: m.msg }).catch(() => {})
  }
  return true
}

// ───────── verificador de vencimiento (cada 1 minuto) ─────────
// Todos los cambios pasan por patch(): lee los datos más recientes y escribe, para no pisar cambios del owner (#addsewa / #renewsewa) a mitad del proceso.
const patch = (jid, fn) => { const l = read(); const r = l.find((v) => v.jid === jid); if (r) { fn(r); write(l) } }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let busy = false
async function tick() {
  if (busy || !systemOn()) return
  const sock = global.mainSock
  if (!sock || !sock.user) return
  busy = true
  try {
    const owner = ownerNum()
    const contact = owner ? `\n➜ Contacta al owner: wa.me/${owner}` : ''
    for (const snap of read()) {
      if (isPerm(snap) || isFree(snap.jid)) continue
      const left = snap.expired - Date.now()
      if (left <= 0) {
        if (snap.expiredNotified) continue
        patch(snap.jid, (r) => { r.expiredNotified = true }) // marcar primero para no enviar dos veces
        await sock.sendMessage(snap.jid, { text: `⏰ *ALQUILER VENCIDO*\n\nEl alquiler de *${botName()}* en este grupo ha terminado. El bot saldrá del grupo.\n¡Gracias por alquilar!${contact}\n➜ Alquilar de nuevo: escribe #sewa` }).catch((e) => console.error('[sewa] no se pudo enviar el mensaje de vencimiento:', e.message))
        await sleep(5000)
        if (isActive(find(snap.jid))) continue // el owner prorrogó durante la espera -> cancelar salida
        await sock.groupLeave(snap.jid).catch((e) => console.error('[sewa] no se pudo salir del grupo', snap.jid, e.message))
        write(read().filter((v) => v.jid !== snap.jid))
      } else if (left <= 3 * DAY) {
        const daysLeft = Math.ceil(left / DAY)
        if (snap.warnedDays === daysLeft) continue
        const sisa = daysLeft > 1 ? `${daysLeft} días` : `${Math.max(1, Math.ceil(left / 3600000))} horas`
        try {
          await sock.sendMessage(snap.jid, { text: `⚠️ *TU ALQUILER ESTÁ POR VENCER*\n\nTiempo restante de *${botName()}* en este grupo: *${sisa}*.\nProrroga antes de que venza para que el bot no salga del grupo.${contact}\n➜ Precios: escribe #sewa` })
          patch(snap.jid, (r) => { r.warnedDays = daysLeft })
        } catch (e) { console.error('[sewa] no se pudo enviar el aviso', snap.jid, e.message) }
      }
    }
  } catch (e) { console.error('[sewa] falló el verificador:', e.message) } finally { busy = false }
}

// ───────── anti secuestro: un no-owner añade el bot a un grupo sin alquiler -> sale ─────────
const digitsOf = (j) => String(typeof j === 'string' ? j : j?.phoneNumber || j?.id || j?.jid || '').split('@')[0].split(':')[0].replace(/\D/g, '')
async function onParticipants(sock, ev) {
  if (ev.action !== 'add' || !systemOn() || !antiCulikOn()) return
  const me = new Set([digitsOf(sock.user?.id), digitsOf(sock.user?.lid)].filter(Boolean))
  const botAdded = (ev.participants || []).some((p) => [p, p?.id, p?.phoneNumber, p?.lid].some((x) => x && me.has(digitsOf(x))))
  if (!botAdded) return
  const group = ev.id
  if (isFree(group) || isActive(find(group))) return
  const author = ev.author || ''
  const authorPn = ev.authorPn || ''
  const access = require('../../lib/access')
  if (String(author).endsWith('@lid') && !authorPn) return // el autor no se puede verificar (LID) -> no salir, por si es el owner
  if (author && access.isOwner([author, authorPn].filter(Boolean).map((x) => (typeof x === 'string' ? x : digitsOf(x))))) return
  await new Promise((r) => setTimeout(r, 1500))
  const owner = ownerNum()
  await sock.sendMessage(group, {
    text: `🚨 *ANTI SECUESTRO DEL BOT*\n\nEl bot *${botName()}* fue añadido a este grupo por un no-owner y el grupo no está registrado en alquiler.\nEl bot va a *salir ahora*.\n\n➜ Alquilar el bot: escribe #sewa o contacta al owner${owner ? ' (wa.me/' + owner + ')' : ''}.`
  }).catch(() => {})
  await sock.groupLeave(group).catch((e) => console.error('[sewa] anti secuestro no pudo salir:', e.message))
}

function attach(sock) {
  if (!sock?.ev) return
  if (sock.__sewaPart) sock.ev.off('group-participants.update', sock.__sewaPart)
  sock.__sewaPart = (ev) => { onParticipants(sock, ev).catch((e) => console.error('[sewa]', e.message)) }
  sock.ev.on('group-participants.update', sock.__sewaPart)
  if (global.__sewaTimer) clearInterval(global.__sewaTimer)
  global.__sewaTimer = setInterval(() => tick().catch(() => {}), 60 * 1000)
  if (global.__sewaTimer.unref) global.__sewaTimer.unref()
}

// ───────── visualización ─────────
function statusText(rec, groupName) {
  if (!isActive(rec)) return null
  if (isPerm(rec)) return `📊 *ESTADO DEL ALQUILER*\n\n📍 *Grupo:* ${groupName}\n📌 *Estado:* ♾️ PERMANENTE\nℹ️ Este grupo está alquilado sin límite de tiempo.`
  const ms = rec.expired - Date.now()
  const d = Math.floor(ms / DAY), h = Math.floor((ms % DAY) / 3600000), mn = Math.floor((ms % 3600000) / 60000)
  const bar = Math.round(Math.min(Math.max(d / 30, 0), 1) * 10)
  const level = d < 3 ? '🔴 CRÍTICO' : d < 7 ? '🟡 ATENCIÓN' : '🟢 SEGURO'
  return `📊 *ESTADO DEL ALQUILER*\n\n📍 *Grupo:* ${groupName}\n📌 *Estado:* ${level}\n⏰ *Tiempo restante:* ${d} días ${h} horas ${mn} minutos\n📅 *Vence:* ${fmtDate(rec.expired)}\n\n[${'█'.repeat(bar)}${'░'.repeat(10 - bar)}]`
}

const sewaPlugin = {
  platform: 'whatsapp',
  name: 'sewa',
  category: 'store',
  desc: 'Precios y cómo alquilar el bot para un grupo',
  gate,
  init: attach,
  api: { activate, find, isPerm, isActive, price, rupiah, fmtDate, botName, ownerNum, successText, read, write },
  isActive: (jid) => isActive(find(jid)),

  async run({ sock, m, prefix: p, reply }) {
    const pr = price()
    const owner = ownerNum()
    let teks = `*🛒 ALQUILER DE ${String(botName()).toUpperCase()}*\n\n╭─❏ Lista de precios\n│▣ 1 mes: ${rupiah(pr.bulan1)}\n│▣ 3 meses: ${rupiah(pr.bulan3)}\n│▣ 6 meses: ${rupiah(pr.bulan6)}\n│▣ 12 meses: ${rupiah(pr.bulan12)}\n│▣ Permanente: ${rupiah(pr.permanen)}\n╰──────────❏\n`
    teks += m.isGroup ? `\n🛒 Comprar ahora: escribe *${p}buysewa 1* (1 mes), *${p}buysewa 3*, *6*, *12* o *permanen* en el grupo que quieres alquilar.` : '\n🛒 Comprar: escribe #buysewa <1|3|6|12|permanen> en el grupo que quieres alquilar.'
    teks += owner ? `\n💬 O contacta al owner: wa.me/${owner}` : ''
    if (m.isGroup) {
      const st = isFree(m.chat) ? '🆓 Este grupo está exento de alquiler' : isActive(find(m.chat)) ? 'Activo ✅' : 'Sin alquiler ❌'
      teks += `\n\n📌 Estado de este grupo: ${st}  (ver detalle: ${p}ceksewa)`
    }
    return reply(teks)
  }
}

export default [
  sewaPlugin,

  {
    platform: 'whatsapp', name: 'ceksewa', alias: ['ceksewagc'], category: 'store', group: true,
    desc: 'Ver estado y tiempo restante del alquiler de este grupo',
    async run({ sock, m, prefix: p, reply }) {
      if (!m.isGroup) return reply('Este comando solo se puede usar en grupos.')
      if (isFree(m.chat)) return reply('🆓 Este grupo está marcado como exento de alquiler, no necesita alquilarse.')
      const meta = await sock.groupMetadata(m.chat).catch(() => null)
      const txt = statusText(find(m.chat), meta?.subject || 'Grupo')
      if (txt) return reply(txt)
      return reply(`\`⌜ ᴀᴄᴄᴇss ᴅᴇɴɪᴇᴅ ⌟\`\n> ◦  sᴛᴀᴛᴜs : _*este grupo no está registrado en alquiler*_\n> ◦  sᴏʟᴜᴄɪóɴ : *escribe ${p}sewa para ver precios*`)
    }
  },

  {
    platform: 'whatsapp', name: 'addsewa', alias: ['addsewagc'], category: 'owner', owner: true,
    desc: 'Añadir alquiler de grupo: #addsewa <días|permanen> (en el grupo) o #addsewa <enlace> <días|permanen>',
    async run({ sock, m, args, prefix: p, reply }) {
      if (!args.length) return reply(`Ejemplo:\n${p}addsewa 30  (dentro del grupo)\n${p}addsewa permanen\n${p}addsewa https://chat.whatsapp.com/xxx 30\n\nDuración: número = días, "1b" = 1 mes (30 días), "permanen" = sin límite.`)
      let target, dur, joinNote = ''
      if (GROUP_LINK.test(args[0])) {
        dur = parseDuration(args[1])
        if (!dur) return reply('❌ Escribe la cantidad de días o "permanen" después del enlace.')
        const code = args[0].match(GROUP_LINK)[1]
        try {
          const id = await sock.groupAcceptInvite(code)
          target = { jid: id, name: '' }
          joinNote = '✅ El bot se unió correctamente mediante el enlace'
        } catch {
          try { const info = await sock.groupGetInviteInfo(code); target = { jid: info.id, name: info.subject || '' }; joinNote = '⏳ El bot aún no está en el grupo (esperando aprobación del admin)' }
          catch { return reply('❌ Enlace no válido o el bot no puede acceder a la información del grupo.') }
        }
      } else {
        dur = parseDuration(args[0])
        if (!dur) return reply(`Formato incorrecto. Ejemplo: ${p}addsewa 30  o  ${p}addsewa permanen`)
        if (!m.isGroup) return reply('Úsalo dentro de un grupo, o incluye el enlace del grupo.')
        target = { jid: m.chat, name: '' }
      }
      const meta = await sock.groupMetadata(target.jid).catch(() => null)
      target.name = meta?.subject || target.name
      const { rec, existed } = activate(target.jid, target.name, dur, m.sender)
      const label = dur.permanent ? 'Permanente ♾️' : `${dur.days} días`
      const txt = successText(target.name, rec, label)
      await reply(`${txt}${joinNote ? '\n\n' + joinNote : ''}${existed ? '\n(prórroga del alquiler existente)' : ''}`)
      if (target.jid !== m.chat && !joinNote.includes('menunggu')) await sock.sendMessage(target.jid, { text: txt }).catch(() => {})
    }
  },

  {
    platform: 'whatsapp', name: 'renewsewa', alias: ['renewsewagc', 'perpanjangsewa'], category: 'owner', owner: true,
    desc: 'Prorrogar alquiler: #renewsewa [días] (en el grupo) o #renewsewa <enlace> <días>',
    async run({ sock, m, args, prefix: p, reply }) {
      let jid, dur
      if (args[0] && GROUP_LINK.test(args[0])) {
        dur = args[1] ? parseDuration(args[1]) : { permanent: false, days: 30 }
        try { jid = (await sock.groupGetInviteInfo(args[0].match(GROUP_LINK)[1])).id } catch { return reply('❌ Enlace de grupo no válido o el bot no tiene acceso.') }
      } else if (m.isGroup) {
        jid = m.chat
        dur = args[0] ? parseDuration(args[0]) : { permanent: false, days: 30 }
      } else return reply(`Ejemplo: ${p}renewsewa 30  (en el grupo)  o  ${p}renewsewa <enlace del grupo> 30`)
      if (!dur) return reply('❌ Formato de duración incorrecto. Ejemplo: 30, 1b o permanen.')
      const cur = find(jid)
      const meta = await sock.groupMetadata(jid).catch(() => null)
      const name = meta?.subject || cur?.name || jid
      if (isPerm(cur) && cur.permanent === true) return reply(`ℹ️ El grupo "${name}" ya es ♾️ PERMANENTE, no necesita prórroga.`)
      const { rec } = activate(jid, name, dur, m.sender)
      return reply(`✅ *RENOVACIÓN EXITOSA*\n\n👥 *Grupo:* ${name}\n⏱️ *Duración:* ${dur.permanent ? 'Permanente ♾️' : dur.days + ' días'}\n📅 *Nuevo vencimiento:* ${isPerm(rec) ? 'Para siempre ♾️' : fmtDate(rec.expired)}`)
    }
  },

  {
    platform: 'whatsapp', name: 'delsewa', alias: ['delsewagc'], category: 'owner', owner: true,
    desc: 'Eliminar alquiler de grupo: #delsewa <nº|id|enlace> (vacío = este grupo)',
    async run({ sock, m, args, prefix: p, reply }) {
      const list = read()
      let jid = null
      if (args[0]) {
        if (/^\d{1,3}$/.test(args[0])) jid = list.filter(isActive)[Number(args[0]) - 1]?.jid
        else jid = (await resolveGroup(sock, args[0]).catch(() => null))?.jid
        if (!jid) return reply(`Grupo no encontrado. Mira el número con ${p}listsewa`)
      } else if (m.isGroup) jid = m.chat
      else return reply(`Úsalo dentro de un grupo, o incluye el número / id / enlace.\nEjemplo: ${p}delsewa 1`)
      const next = list.filter((v) => v.jid !== jid)
      if (next.length === list.length) return reply('❌ Ese grupo no está en la base de datos de alquileres.')
      write(next)
      const meta = await sock.groupMetadata(jid).catch(() => null)
      return reply(`✅ *¡El alquiler del grupo "${meta?.subject || jid}" fue eliminado!*`)
    }
  },

  {
    platform: 'whatsapp', name: 'listsewa', alias: ['listsewagc'], category: 'owner', owner: true,
    desc: 'Lista de grupos que alquilan el bot',
    async run({ sock, reply }) {
      const active = read().filter(isActive)
      if (!active.length) return reply('❌ Aún no hay grupos que alquilen el bot.')
      let all = {}
      try { all = await sock.groupFetchAllParticipating() } catch {}
      const now = Date.now()
      let t = `📋 *LISTA DE ALQUILERES DEL BOT*\n\nTotal: ${active.length} grupos activos\n\n`
      active.forEach((r, i) => {
        const nm = all[r.jid]?.subject || r.name || r.jid
        if (isPerm(r)) return void (t += `${i + 1}. ${nm}\n   📅 Vence: ♾️ Permanente\n\n`)
        const ms = r.expired - now
        t += `${i + 1}. ${nm}\n   📅 Vence: ${new Date(r.expired).toLocaleDateString('es-ES', { timeZone: tz() })} (${Math.floor(ms / DAY)}d ${Math.floor((ms % DAY) / 3600000)}h)\n\n`
      })
      return reply(t.trim())
    }
  },

  {
    platform: 'whatsapp', name: 'setsewa', category: 'owner', owner: true,
    desc: 'Configurar el sistema de alquiler: on|off, harga, anticulik, bebas',
    async run({ m, args, prefix: p, reply }) {
      const sub = String(args[0] || '').toLowerCase()
      const onOff = (v) => /^(on|aktif|1|true|enable)$/.test(v) ? true : /^(off|mati|nonaktif|0|false|disable)$/.test(v) ? false : null
      if (!sub) {
        const pr = price()
        return reply(`\`⌜ SISTEMA DE ALQUILER DE GRUPOS ⌟\`\n> ◦ *Estado :* ${systemOn() ? '✅ ACTIVO (grupos obligados a alquilar)' : '❌ INACTIVO (todos los grupos pueden usarlo)'}\n> ◦ *Anti secuestro :* ${antiCulikOn() ? '✅ ON' : '❌ OFF'}\n> ◦ *Grupos exentos :* ${freeGroups().length}\n> ◦ *Precio :* 1b ${rupiah(pr.bulan1)} • 3b ${rupiah(pr.bulan3)} • 6b ${rupiah(pr.bulan6)} • 12b ${rupiah(pr.bulan12)} • permanente ${rupiah(pr.permanen)}\n\n*Uso:*\n> ◦ ${p}setsewa on / off\n> ◦ ${p}setsewa anticulik on / off\n> ◦ ${p}setsewa harga <1|3|6|12|permanen> <monto>\n> ◦ ${p}setsewa bebas  (marcar este grupo exento de alquiler / quitarlo)\n\n⚠️ Con ON, los grupos sin alquiler no son atendidos (el owner sigue pudiendo).`)
      }
      if (onOff(sub) !== null) {
        const v = onOff(sub); config.set('sewaSystem', v)
        return reply(v ? `✅ *Sistema de Alquiler ACTIVO*\nEl bot solo atiende grupos que ya alquilaron. Registra un grupo con ${p}addsewa.` : '✅ *Sistema de Alquiler INACTIVO*\nEl bot se puede usar en todos los grupos sin alquiler.')
      }
      if (sub === 'anticulik') {
        const v = onOff(String(args[1] || '').toLowerCase())
        if (v === null) return reply(`Ejemplo: ${p}setsewa anticulik on`)
        config.set('sewaAntiCulik', v)
        return reply(`✅ Anti secuestro ${v ? 'ACTIVO — el bot sale solo si un no-owner lo añade a un grupo sin alquiler (requiere el sistema de alquiler ON).' : 'INACTIVO.'}`)
      }
      if (sub === 'bebas' || sub === 'free') {
        if (!m.isGroup) return reply('Úsalo dentro del grupo que quieres exentar del alquiler.')
        const cur = freeGroups()
        const next = cur.includes(m.chat) ? cur.filter((j) => j !== m.chat) : [...cur, m.chat]
        config.set('sewaFreeGroups', next)
        return reply(next.includes(m.chat) ? '🆓 Este grupo ahora está *exento de alquiler* (no se bloquea ni el bot se va).' : '↩️ Este grupo ya no está exento de alquiler.')
      }
      if (sub === 'harga' || sub === 'price') {
        const map = { 1: 'bulan1', 3: 'bulan3', 6: 'bulan6', 12: 'bulan12', permanen: 'permanen', perm: 'permanen' }
        const key = map[String(args[1] || '').toLowerCase()]
        const val = Number(String(args[2] || '').replace(/\D/g, ''))
        if (!key || !val) return reply(`Ejemplo: ${p}setsewa harga 1 15000\n${p}setsewa harga permanen 200000`)
        config.set('sewaHarga', { ...price(), [key]: val })
        return reply(`✅ Precio de ${key === 'permanen' ? 'permanente' : key.replace('bulan', '') + ' meses'} cambiado a ${rupiah(val)}.`)
      }
      return reply(`Comando no reconocido. Escribe ${p}setsewa para ver la ayuda.`)
    }
  }
]
