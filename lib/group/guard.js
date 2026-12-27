// cr: Haimiya MD
// Penjaga grup: antilink + antiswgc.
// Dipanggil handler.js untuk SETIAP pesan grup (termasuk non-command) lewat enforce(sock, m).
// Pengaturan per grup disimpan di database/antigc.json:
//   { '<group-jid>': { antilink: { on, mode: 'gc'|'all', action: 'delete'|'kick' },
//                      antiswgc: { on, action: 'delete'|'kick', admin: true|false },
//                      antitagsw: { on, action: 'delete'|'kick', admin: true|false } } }
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import access from '../access.js'

const FILE = path.join(__dirname, '..', '..', 'database', 'antigc.json')
let cache = null

function load() {
  if (cache) return cache
  try { const o = JSON.parse(fs.readFileSync(FILE, 'utf8')); cache = o && typeof o === 'object' ? o : {} } catch { cache = {} }
  return cache
}
function save() {
  fs.mkdirSync(path.dirname(FILE), { recursive: true })
  fs.writeFileSync(FILE + '.tmp', JSON.stringify(cache, null, 2))
  fs.renameSync(FILE + '.tmp', FILE)
}
const LINK_FEATURES = ['antilinkgc', 'antilinkch', 'antilinkall']
function get(group, feature) {
  const g = load()[group] || {}
  let saved = g[feature]
  const old = g.antilink // pengaturan versi lama { on, mode, action }
  if (!saved && old && feature === (old.mode === 'all' ? 'antilinkall' : 'antilinkgc')) saved = { on: old.on, action: old.action }
  return { on: false, action: 'delete', ...(saved || {}) }
}
function set(group, feature, patch) {
  const db = load()
  db[group] = db[group] || {}
  db[group][feature] = { ...get(group, feature), ...patch }
  save()
  return db[group][feature]
}

const num = (jid) => String(jid || '').split('@')[0].split(':')[0]
const isAdminRole = (p) => p?.admin === 'admin' || p?.admin === 'superadmin'
const idsOf = (p) => [p.id, p.lid, p.jid, p.phoneNumber].filter(Boolean).map(num)
const findParticipant = (meta, wanted) => {
  const w = new Set(wanted.filter(Boolean).map(num))
  return (meta.participants || []).find((p) => idsOf(p).some((x) => w.has(x)))
}

// ── Deteksi ────────────────────────────────────────────────────────────────
const GC_LINK = /chat\.whatsapp\.com\/([A-Za-z0-9]{10,})/i
const TLD = 'com|net|org|id|xyz|me|io|co|gg|ly|link|site|online|shop|store|info|biz|tv|cc|app|dev|ru|tk|ml|ga|cf|gq|top|club|my\\.id|web\\.id|co\\.id|sch\\.id'
const CH_LINK = /whatsapp\.com\/channel\/[A-Za-z0-9]+/i
const ANY_LINK = new RegExp(`(https?:\\/\\/|www\\.)\\S+|\\b[a-z0-9-]+\\.(${TLD})(\\/\\S*)?\\b`, 'i')

// Tag grup ke status WhatsApp ("SW grup") masuk ke grup sebagai pesan khusus.
function isStatusMention(raw) {
  const seen = new Set()
  const walk = (o, d) => {
    if (!o || typeof o !== 'object' || d > 6 || seen.has(o)) return false
    seen.add(o)
    for (const [k, v] of Object.entries(o)) {
      if (k === 'quotedMessage') continue
      if (k === 'groupStatusMentionMessage' || k === 'groupMentionedMessage' || k === 'statusMentionMessage') return true
      if (k === 'protocolMessage' && v && (v.type === 25 || v.type === 'STATUS_MENTION_MESSAGE')) return true
      if (v && typeof v === 'object' && walk(v, d + 1)) return true
    }
    return false
  }
  return walk(raw, 0)
}

// Status yang dikirim ke dalam grup (SWGC). Menelusuri semua pembungkus (ephemeral, viewOnce, dll),
// kecuali pesan yang hanya DIKUTIP (membalas SWGC orang lain tidak dihitung).
function isGroupStatus(raw) {
  const seen = new Set()
  const walk = (o, d) => {
    if (!o || typeof o !== 'object' || d > 8 || seen.has(o)) return false
    seen.add(o)
    for (const [k, v] of Object.entries(o)) {
      if (k === 'quotedMessage') continue
      if (/^groupStatusMessage/i.test(k)) return true
      if (k === 'isGroupStatus' && v === true) return true
      if (v && typeof v === 'object' && walk(v, d + 1)) return true
    }
    return false
  }
  return walk(raw, 0)
}

// Teks pesan + undangan grup/saluran yang tidak berupa teks.
function linkText(m) {
  const raw = m.msg?.message || {}
  const o = raw.ephemeralMessage?.message || raw
  let t = m.text || ''
  const inv = o.groupInviteMessage
  if (inv) t += ` https://chat.whatsapp.com/${inv.inviteCode || 'undangangrup'}`
  if (o.newsletterAdminInviteMessage || o.newsletterFollowerInviteMessageV2) t += ' https://whatsapp.com/channel/undangan'
  return t
}

async function punish(sock, m, meta, target, action, reason) {
  const mention = target?.id || m.sender
  await deleteMsg(sock, m)
  let text = `⚠️ @${num(mention)} ${reason}.`
  if (action === 'kick') {
    try {
      await sock.groupParticipantsUpdate(m.chat, [mention], 'remove')
      text += '\nMember dikeluarkan dari grup.'
    } catch (e) { console.error('[guard:kick]', e.message); text += '\nPesan dihapus (gagal mengeluarkan member).' }
  } else text += '\nPesan dihapus.'
  await sock.sendMessage(m.chat, { text, mentions: [mention] }).catch(() => {})
}


// Kunci hapus pesan yang kuat (grup LID: participant bisa kosong -> pakai cadangan).
async function deleteMsg(sock, m, tag = 'guard') {
  const key = { remoteJid: m.chat, fromMe: false, id: m.key.id, participant: m.key.participant || m.key.participantAlt || m.key.participantPn || m.sender }
  try {
    await sock.sendMessage(m.chat, { delete: key })
    console.log(`[${tag}] hapus ${m.type} id=${key.id} participant=${key.participant} -> terkirim`)
    return true
  } catch (e) {
    console.error(`[${tag}] hapus GAGAL id=${key.id}:`, e.message)
    return false
  }
}

// Mode tes: owner/admin juga kena (hanya hapus pesan, tanpa kick) selama beberapa menit.
function testActive(chat) { return Number(((load()[chat] || {}).guardtest || {}).until) > Date.now() }
function setTest(chat, minutes) {
  const db = load()
  db[chat] = db[chat] || {}
  db[chat].guardtest = { until: minutes > 0 ? Date.now() + minutes * 60e3 : 0 }
  save()
  return db[chat].guardtest.until
}

const noticed = new Map()
async function notifyBotNotAdmin(sock, m, who = 'Antiswgc') { // maksimal 1x per 10 menit per grup
  if (Date.now() - (noticed.get(m.chat) || 0) < 600e3) return
  noticed.set(m.chat, Date.now())
  await sock.sendMessage(m.chat, { text: `⚠️ ${who} mendeteksi status grup, tapi bot belum jadi admin sehingga tidak bisa menghapusnya. Jadikan bot admin grup.` }).catch(() => {})
}

// antiswgc: hapus status grup, tegur pelaku (dan keluarkan kalau mode kick).
async function punishSwgc(sock, m, target, action) {
  const mention = target?.id || m.sender
  const deleted = await deleteMsg(sock, m, 'antiswgc')
  let text = `*PERINGATAN*\n@${num(mention)} dilarang kirim status grup di sini.`
  if (!deleted) text += '\nPesannya gagal dihapus, cek apakah bot masih jadi admin.'
  if (action === 'kick') {
    try {
      await sock.groupParticipantsUpdate(m.chat, [mention], 'remove')
      text += '\nMember dikeluarkan dari grup.'
    } catch (e) { console.error('[guard:kick]', e.message); text += '\nGagal mengeluarkan member.' }
  }
  await sock.sendMessage(m.chat, { text, mentions: [mention] }).catch(() => {})
}

// Tutup grup sebentar, lalu buka lagi. Grup yang memang sedang tertutup dibiarkan.
const CLOSE_MS = 3000
const closing = new Set()
async function closeBriefly(sock, chat, alreadyClosed) {
  if (alreadyClosed || closing.has(chat)) return
  closing.add(chat)
  try {
    await sock.groupSettingUpdate(chat, 'announcement')
    await new Promise((done) => setTimeout(done, CLOSE_MS))
    await sock.groupSettingUpdate(chat, 'not_announcement')
  } catch (e) {
    console.error('[antiswgc] gagal tutup/buka grup:', e.message)
  } finally {
    closing.delete(chat)
  }
}

const TAGSW_WARN_LIMIT = 3
// antitagsw: hapus pesan tag-status; mode kick = peringatan sampai batas, lalu dikeluarkan
async function punishTagSw(sock, m, meta, target, action) {
  const mention = target?.id || m.sender
  await deleteMsg(sock, m)
  if (action !== 'kick') {
    return sock.sendMessage(m.chat, { text: `⚠️ @${num(mention)} dilarang menandai grup ke status WA.\nPesan dihapus.`, mentions: [mention] }).catch(() => {})
  }
  const db = load()
  db[m.chat] = db[m.chat] || {}
  const warns = db[m.chat].tagswWarn = db[m.chat].tagswWarn || {}
  const key = num(target ? (idsOf(target).find((x) => /^\d{8,15}$/.test(x)) || mention) : mention)
  const count = (warns[key] || 0) + 1
  if (count < TAGSW_WARN_LIMIT) {
    warns[key] = count
    save()
    return sock.sendMessage(m.chat, { text: `⚠️ @${num(mention)} menandai grup ke status WA.\nPeringatan ${count}/${TAGSW_WARN_LIMIT} • pesan dihapus.`, mentions: [mention] }).catch(() => {})
  }
  delete warns[key]
  save()
  let out = `🚫 @${num(mention)} mencapai ${TAGSW_WARN_LIMIT} peringatan tag status.`
  try { await sock.groupParticipantsUpdate(m.chat, [mention], 'remove'); out += '\nMember dikeluarkan dari grup.' } catch (e) { console.error('[guard:kick]', e.message); out += '\nGagal mengeluarkan member.' }
  return sock.sendMessage(m.chat, { text: out, mentions: [mention] }).catch(() => {})
}
const botIsAdmin = (sock, meta) => isAdminRole(findParticipant(meta, [sock.user?.id, sock.user?.lid]))

// true = pesan ditangani (dihapus) -> handler berhenti.
async function enforce(sock, m) {
  if (!m.isGroup || m.fromMe) return false
  if (global.swgcDebug) console.log('[antiswgc:debug]', m.chat, 'type=' + m.type, 'keys=' + Object.keys(m.msg?.message || {}).join(','))
  const swgc = get(m.chat, 'antiswgc')
  const tagsw = get(m.chat, 'antitagsw')
  const cfg = Object.fromEntries(LINK_FEATURES.map((k) => [k, get(m.chat, k)]))
  if (!swgc.on && !tagsw.on && !LINK_FEATURES.some((k) => cfg[k].on)) return false

  const body = linkText(m)
  let hits = []
  // tag grup ke status milik antitagsw kalau fitur itu aktif; kalau mati, antiswgc yang menangani
  const tag = tagsw.on && isStatusMention(m.msg?.message)
  const sw = !tag && swgc.on && (isGroupStatus(m.msg?.message) || isStatusMention(m.msg?.message))
  const swAny = sw || tag
  if (!swAny) {
    if (cfg.antilinkgc.on && GC_LINK.test(body)) hits.push('antilinkgc')
    if (cfg.antilinkch.on && CH_LINK.test(body)) hits.push('antilinkch')
    if (cfg.antilinkall.on && ANY_LINK.test(body)) hits.push('antilinkall')
  }
  if (!swAny && !hits.length) return false
  const dbg = (...a) => { if (swAny) console.log(sw ? '[antiswgc]' : '[antitagsw]', m.chat, ...a) }
  if (swAny) dbg('terdeteksi', sw ? 'SWGC/tag status' : 'tag grup ke status', 'dari', m.sender)

  const ids = [m.sender, ...(m.altIds || []), m.key?.participant].filter(Boolean)
  const testMode = testActive(m.chat)
  if (access.isOwner(ids) && !testMode) { dbg('dilewati: pengirim adalah owner bot (pakai .antiswgc test untuk tes dari akun owner)'); return false }

  let meta
  try { meta = await sock.groupMetadata(m.chat) } catch (e) { console.error('[guard:meta]', e.message); return false }
  const botP = findParticipant(meta, [sock.user?.id, sock.user?.lid])
  if (!botP || !isAdminRole(botP)) { // bot bukan admin -> tidak bisa hapus
    dbg('dilewati: bot bukan admin grup')
    if (swAny) await notifyBotNotAdmin(sock, m, sw ? 'Antiswgc' : 'Antitagsw')
    return false
  }
  const target = findParticipant(meta, ids)
  const senderIsAdmin = !!target && isAdminRole(target)
  if (senderIsAdmin && !testMode && !(sw && swgc.admin) && !(tag && tagsw.admin)) { dbg('dilewati: pengirim admin grup (pakai .antiswgc test untuk tes)'); return false } // admin bebas, kecuali .antiswgc on --admin
  if (testMode) dbg('MODE TES: owner/admin ikut dihukum, hanya hapus pesan')

  if (sw) {
    await punishSwgc(sock, m, target, testMode || senderIsAdmin ? 'delete' : swgc.action) // admin tidak pernah di-kick
    closeBriefly(sock, m.chat, meta.announce) // tanpa await: handler tidak perlu menunggu 3 detik
    return true
  }
  if (tag) {
    await punishTagSw(sock, m, meta, target, testMode || senderIsAdmin ? 'delete' : tagsw.action)
    return true
  }
  if (hits.includes('antilinkgc') && !hits.includes('antilinkall')) { // link grup SENDIRI boleh
    try {
      const code = await sock.groupInviteCode(m.chat)
      const found = [...body.matchAll(new RegExp(GC_LINK.source, 'gi'))].map((x) => x[1])
      if (code && found.every((c) => c === code)) hits = hits.filter((k) => k !== 'antilinkgc')
    } catch {}
  }
  if (!hits.length) return false
  const action = !testMode && hits.some((k) => cfg[k].action === 'kick') ? 'kick' : 'delete'
  const what = hits.includes('antilinkgc') ? 'link grup WhatsApp' : hits.includes('antilinkch') ? 'link saluran' : 'link'
  await punish(sock, m, meta, target, action, `dilarang mengirim ${what} di grup ini`)
  return true
}

// ── Antitagsw: orang yang menandai (tag) nomor bot di status WA -> bot menerima pesan tag di chat PRIBADI.
// Pengaturan global (bukan per grup), disimpan di kunci '__global'.
function getGlobal() { return { on: false, action: 'block', ...((load().__global || {}).antitagsw || {}) } }
function setGlobal(patch) {
  const db = load()
  db.__global = db.__global || {}
  db.__global.antitagsw = { ...getGlobal(), ...patch }
  save()
  return db.__global.antitagsw
}
const warned = new Map()
async function enforceDm(sock, m) {
  if (m.isGroup || m.fromMe) return false
  const cfg = getGlobal()
  if (!cfg.on || !isStatusMention(m.msg?.message)) return false
  const ids = [m.sender, ...(m.altIds || []), m.chat].filter(Boolean)
  if (access.isOwner(ids)) return false
  if (cfg.action === 'block') {
    try { await sock.updateBlockStatus(m.chat, 'block') } catch (e) { console.error('[guard:block]', e.message) }
    return true
  }
  const last = warned.get(m.chat) || 0
  if (Date.now() - last > 3600e3) { // peringatan maksimal 1x per jam per orang
    warned.set(m.chat, Date.now())
    await sock.sendMessage(m.chat, { text: '⚠️ Jangan menandai bot di status ya. Kalau diulang, kamu akan diblokir.' }).catch(() => {})
  }
  return true
}

// ── Util untuk plugin perintah ─────────────────────────────────────────────
async function requireAdmin(sock, m, isOwner) {
  const meta = await sock.groupMetadata(m.chat).catch(() => null)
  if (!meta) return { error: 'Gagal mengambil metadata grup.' }
  const p = findParticipant(meta, [m.sender, ...(m.altIds || []), m.key?.participant])
  if (!(p && isAdminRole(p)) && !isOwner) return { error: 'Khusus admin grup / owner.' }
  const bot = findParticipant(meta, [sock.user?.id, sock.user?.lid])
  return { meta, botAdmin: !!(bot && isAdminRole(bot)) }
}

const _exports = { testActive, setTest, enforce, enforceDm, botIsAdmin, getGlobal, setGlobal, get, set, requireAdmin, isStatusMention, isGroupStatus, CH_LINK, GC_LINK, ANY_LINK }

export default _exports
export { _exports as 'module.exports' }
