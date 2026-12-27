// Proteksi grup tambahan (diport dari reze): antijudol, antiphising, anticustom,
// antifake, antikick, antiadmin, anticulik.
// Setelan per grup lewat lib/group/moderation.js (database/moderation.json, kunci 'protect').
// Setelan global (anticulik) di database/protect.json.
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import mod from './moderation.js'
import access from '../access.js'
import detect from './protect-detect.js'

const FEATURES = {
  antijudol: 'Hapus konten judi online / slot / togel',
  antiphising: 'Hapus pesan phising & link mencurigakan',
  anticustom: 'Hapus pesan yang cocok dengan aturan buatan admin',
  antifake: 'Keluarkan member baru dengan kode negara tidak diizinkan',
  antikick: 'Kembalikan member yang dikeluarkan tanpa izin',
  antiadmin: 'Batalkan promosi admin tanpa izin'
}
const TEXT_FEATURES = ['antijudol', 'antiphising', 'anticustom']
const DEFAULTS = {
  antijudol: { on: false, action: 'delete' },
  antiphising: { on: false, action: 'delete' },
  anticustom: { on: false, action: 'delete', rules: [] },
  antifake: { on: false, allow: ['62'] },
  antikick: { on: false },
  antiadmin: { on: false }
}

const all = (group) => mod.getRaw(group, 'protect', {})
const get = (group, feature) => ({ ...DEFAULTS[feature], ...(all(group)[feature] || {}) })
function set(group, feature, patch) {
  const cur = all(group)
  const next = { ...get(group, feature), ...patch }
  mod.setRaw(group, 'protect', { ...cur, [feature]: next })
  return next
}

// ── setelan global ──
const GFILE = path.join(__dirname, '..', '..', 'database', 'protect.json')
function getGlobal() {
  try { return { anticulik: false, ...JSON.parse(fs.readFileSync(GFILE, 'utf8')) } } catch { return { anticulik: false } }
}
function setGlobal(patch) {
  const next = { ...getGlobal(), ...patch }
  fs.mkdirSync(path.dirname(GFILE), { recursive: true })
  fs.writeFileSync(GFILE + '.tmp', JSON.stringify(next, null, 2))
  fs.renameSync(GFILE + '.tmp', GFILE)
  return next
}

// ── util identitas ──
const num = mod.num
const isAdmin = (p) => p?.admin === 'admin' || p?.admin === 'superadmin'
const idsOf = (p) => [p?.id, p?.lid, p?.jid, p?.phoneNumber].filter(Boolean).map(num)
const find = (meta, ids) => {
  const w = new Set(ids.filter(Boolean).map(num))
  return (meta.participants || []).find((p) => idsOf(p).some((x) => w.has(x)))
}
const botIdsOf = (sock) => [sock.user?.id, sock.user?.lid]
const toPlain = (p) => (typeof p === 'string' ? { id: p } : p || {})

async function deleteMsg(sock, m) {
  const key = { remoteJid: m.chat, fromMe: false, id: m.key.id, participant: m.key.participant || m.key.participantAlt || m.key.participantPn || m.sender }
  try { await sock.sendMessage(m.chat, { delete: key }); return true } catch (e) { console.error('[protect:hapus]', e.message); return false }
}

// ── aturan custom ──
function matchRule(text, rules) {
  for (const r of rules || []) {
    if (!r?.pattern) continue
    if (r.type === 'regex') {
      try { if (new RegExp(r.pattern, 'i').test(text)) return r } catch {}
    } else if (text.toLowerCase().includes(String(r.pattern).toLowerCase())) return r
  }
  return null
}

const LABEL = { antijudol: 'konten judi online', antiphising: 'konten phising', anticustom: 'pesan yang melanggar aturan grup' }

// Kembalikan { feature, detail } kalau pesan melanggar, atau null.
function check(group, text) {
  if (!text) return null
  const cfg = Object.fromEntries(TEXT_FEATURES.map((k) => [k, get(group, k)]))
  if (!TEXT_FEATURES.some((k) => cfg[k].on)) return null
  if (cfg.antijudol.on) { const r = detect.detectJudol(text); if (r.matched) return { feature: 'antijudol', detail: r.matches.slice(0, 3).join(', ') } }
  if (cfg.antiphising.on) { const r = detect.detectPhishing(text); if (r.matched) return { feature: 'antiphising', detail: r.matches.slice(0, 3).join(', ') } }
  if (cfg.anticustom.on) { const r = matchRule(text, cfg.anticustom.rules); if (r) return { feature: 'anticustom', detail: r.name || r.pattern } }
  return null
}

// true = pesan dihapus -> handler berhenti.
async function enforce(sock, m) {
  if (!m.isGroup || m.fromMe) return false
  const hit = check(m.chat, String(m.text || ''))
  if (!hit) return false
  const ids = [m.sender, ...(m.altIds || []), m.key?.participant].filter(Boolean)
  if (access.isOwner(ids)) return false
  const meta = await sock.groupMetadata(m.chat).catch(() => null)
  if (!meta) return false
  if (!isAdmin(find(meta, botIdsOf(sock)))) return false // bot bukan admin -> tidak bisa hapus
  const target = find(meta, ids)
  if (isAdmin(target)) return false
  const cfg = get(m.chat, hit.feature)
  const mention = target?.id || m.sender
  await deleteMsg(sock, m)
  let text = `⚠️ @${num(mention)} terdeteksi mengirim ${LABEL[hit.feature]}.`
  if (cfg.action === 'kick') {
    try { await sock.groupParticipantsUpdate(m.chat, [mention], 'remove'); text += '\nMember dikeluarkan dari grup.' }
    catch (e) { console.error('[protect:kick]', e.message); text += '\nPesan dihapus (gagal mengeluarkan member).' }
  } else text += '\nPesan dihapus.'
  await sock.sendMessage(m.chat, { text, mentions: [mention] }).catch(() => {})
  return true
}

// ── event anggota grup ──
async function onParticipants(sock, ev) {
  const { id: group, action, author } = ev || {}
  if (!group || !String(group).endsWith('@g.us')) return
  const botNums = botIdsOf(sock).filter(Boolean).map(num)
  const people = (ev.participants || []).map(toPlain)
  const authorIds = [author, ev.authorPn].filter(Boolean)
  const byBot = authorIds.some((x) => botNums.includes(num(x)))

  // anticulik (global): bot ditambahkan ke grup oleh orang yang bukan owner -> bot keluar
  if (action === 'add' && getGlobal().anticulik && people.some((p) => idsOf(p).some((x) => botNums.includes(x)))) {
    if (authorIds.length && !access.isOwner(authorIds)) {
      await sock.sendMessage(group, { text: '🚫 Anticulik aktif: bot tidak boleh ditambahkan tanpa izin owner. Bot keluar dari grup ini.' }).catch(() => {})
      await sock.groupLeave(group).catch((e) => console.error('[protect:leave]', e.message))
    }
    return
  }
  if (byBot) return // aksi bot sendiri jangan diproses lagi

  const fake = action === 'add' && get(group, 'antifake').on
  const kick = action === 'remove' && get(group, 'antikick').on
  const adm = action === 'promote' && get(group, 'antiadmin').on
  if (!fake && !kick && !adm) return

  const meta = await sock.groupMetadata(group).catch(() => null)
  if (!meta || !isAdmin(find(meta, botIdsOf(sock)))) return
  const actor = authorIds.length ? find(meta, authorIds) : null
  const actorJid = actor?.id || author
  const trusted = new Set([...botNums, meta.owner, meta.ownerPn].filter(Boolean).map(num))
  const actorTrusted = authorIds.some((x) => trusted.has(num(x))) || access.isOwner(authorIds) || actor?.admin === 'superadmin'
  const say = (text, mentions) => sock.sendMessage(group, { text, mentions: mentions.filter(Boolean) }).catch(() => {})

  if (fake) {
    const allow = get(group, 'antifake').allow
    for (const p of people) {
      const joinedBySelf = !authorIds.length || idsOf(p).some((x) => authorIds.map(num).includes(x))
      if (!joinedBySelf) continue // ditambahkan langsung oleh admin/member lain: dibiarkan
      const real = find(meta, [p.id, p.lid, p.phoneNumber]) || p
      const phone = [real.phoneNumber, p.phoneNumber, real.id, p.id].filter(Boolean).find((x) => /@s\.whatsapp\.net$/.test(x))
      if (!phone) continue // hanya punya LID: nomornya tidak diketahui, tidak ditindak
      const n = num(phone)
      if (allow.some((c) => n.startsWith(c))) continue
      const jid = real.id || p.id
      await sock.groupParticipantsUpdate(group, [jid], 'remove').catch(() => {})
      await say(`⊘ Antifake: @${n} dikeluarkan (kode negara tidak diizinkan).`, [phone])
    }
    return
  }

  if (!author || actorTrusted) return

  if (kick) {
    const victims = people.filter((p) => !idsOf(p).some((x) => authorIds.map(num).includes(x))) // keluar sendiri bukan ditendang
    if (!victims.length) return
    const back = []
    for (const v of victims) {
      const ok = await sock.groupParticipantsUpdate(group, [v.id], 'add').then((r) => String(r?.[0]?.status ?? '200') === '200').catch(() => false)
      if (ok) back.push(v.id)
    }
    await say(`🛡️ Antikick: @${num(actorJid)} mengeluarkan member tanpa izin.${back.length ? `\nDikembalikan: ${back.map((j) => '@' + num(j)).join(', ')}` : '\nGagal mengembalikan (mungkin privasi undangan, tambahkan manual).'}`, [actorJid, ...back])
    return
  }

  if (adm) {
    const promoted = people.map((p) => find(meta, [p.id, p.lid, p.phoneNumber])?.id || p.id)
      .filter((j) => !authorIds.map(num).includes(num(j)) && !trusted.has(num(j)))
    if (!promoted.length) return
    await sock.groupParticipantsUpdate(group, promoted, 'demote').catch(() => {})
    await sock.groupParticipantsUpdate(group, [actorJid], 'demote').catch(() => {})
    await say(`🛡️ Antiadmin: @${num(actorJid)} menambah admin tanpa izin. Promosi dibatalkan, pelaku diturunkan.`, [actorJid, ...promoted])
  }
}

// aman dipanggil berulang (socket baru / hot reload)
function attach(sock) {
  if (!sock?.ev) return
  if (sock.__protect) sock.ev.off('group-participants.update', sock.__protect)
  sock.__protect = (ev) => { onParticipants(sock, ev).catch((e) => console.error('[protect]', e.message)) }
  sock.ev.on('group-participants.update', sock.__protect)
}

const _exports = { FEATURES, TEXT_FEATURES, get, set, getGlobal, setGlobal, check, enforce, onParticipants, attach }

export default _exports
export { _exports as 'module.exports' }
