// Sewa bot per grup — di-port dari Haimiya AI (addsewagc / renewsewagc / ceksewagc / listsewagc / delsewagc / sewa / setsewa).
// Data: database/sewa.json  [{ jid, name, expired (ms | null), permanent, addedBy, addedAt, warnedDays, expiredNotified }]
//
// Owner:   .addsewa <hari|permanen>  (di grup)   .addsewa <link grup> <hari|permanen>
//          .renewsewa [hari]  /  .renewsewa <link> <hari>      .delsewa <id|link>      .listsewa
//          .setsewa on|off | harga <1|3|6|12|permanen> <nominal> | anticulik on|off | bebas (grup ini bebas sewa)
// User:    .sewa (info & harga)   .ceksewa (status sewa grup ini)
//
// Cara kerja:
//   - .setsewa on  -> grup yang belum sewa tidak dilayani (owner selalu lolos). Dicek di handler.js lewat gate().
//   - Pengecek tiap 1 menit: pengingat saat sisa <= 3 hari, saat habis bot pamit lalu keluar grup (record dihapus).
//   - .setsewa anticulik on -> bot yang ditambahkan non-owner ke grup belum sewa langsung keluar sendiri.
//   - Default: sistem OFF (global.sewaSystem di settings.js), jadi grup lama tidak terblokir sampai owner mengaktifkannya.
// Pembelian sewa (.buysewa, pembayaran manual yang bisa diatur sendiri) ada di plugins/owner/sewapay.js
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
const EXEMPT = new Set(['sewa', 'ceksewa', 'ceksewagc', 'owner', 'buysewa', 'bayar', 'batalsewa']) // buysewa/bayar/batalsewa = pembelian sewa (plugins/owner/sewapay.js)
const DEFAULT_PRICE = { bulan1: 10000, bulan3: 25000, bulan6: 45000, bulan12: 80000, permanen: 150000 }

// ───────── data ─────────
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
const fmtDate = (ms) => new Date(ms).toLocaleString('id-ID', { timeZone: tz(), day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
const ownerNum = () => String((config.get('ownerContact') || [].concat(config.get('owner') || [])[0] || '')).replace(/\D/g, '')
const botName = () => config.get('botName') || global.botName || 'Bot'

// "30" / "30d" / "30hari" = hari, "1b" / "1bulan" = 30 hari, "permanen" = null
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

// tambah / perpanjang. Permanen menang atas durasi.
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
  `✅ *SEWA AKTIF*\n\n👥 *Grup:* ${name || rec.jid}\n⏱️ *Durasi:* ${label}\n📅 *Expired:* ${isPerm(rec) ? 'Selamanya ♾️ (tanpa batas waktu)' : fmtDate(rec.expired)}\n\nTerima kasih sudah menyewa *${botName()}*. Ketik menu untuk melihat fitur.`

// ───────── gerbang akses (dipanggil handler.js) ─────────
const deniedAt = new Map()
function known(command) {
  try { return require('../../lib/loader').getEntries().some((e) => e.cmd === command || (e.alias || []).includes(command)) } catch { return true }
}
// true = perintah diblok (sudah dibalas)
async function gate(sock, m, command, prefix) {
  if (!systemOn() || !m.isGroup) return false
  if (EXEMPT.has(command) || isFree(m.chat) || isActive(find(m.chat))) return false
  if (!known(command)) return false
  const last = deniedAt.get(m.chat) || 0
  if (Date.now() - last > 30000) {
    deniedAt.set(m.chat, Date.now())
    const owner = ownerNum()
    await sock.sendMessage(m.chat, {
      text: `\`⌜ ᴀᴄᴄᴇss ᴅᴇɴɪᴇᴅ ⌟\`\n> ◦  sᴛᴀᴛᴜs : _*grup ini belum terdaftar sewa*_\n> ◦  ɪɴғᴏ : perintah bot dinonaktifkan di grup ini\n> ◦  sᴏʟᴜsɪ : *ketik ${prefix}sewa untuk info harga${owner ? ', atau hubungi wa.me/' + owner : ''}*`
    }, { quoted: m.msg }).catch(() => {})
  }
  return true
}

// ───────── pengecek expired (tiap 1 menit) ─────────
// Semua perubahan lewat patch(): baca data terbaru lalu tulis, supaya tidak menimpa perubahan owner (.addsewa / .renewsewa) di tengah proses.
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
    const contact = owner ? `\n➜ Hubungi owner: wa.me/${owner}` : ''
    for (const snap of read()) {
      if (isPerm(snap) || isFree(snap.jid)) continue
      const left = snap.expired - Date.now()
      if (left <= 0) {
        if (snap.expiredNotified) continue
        patch(snap.jid, (r) => { r.expiredNotified = true }) // tandai dulu supaya tidak terkirim ganda
        await sock.sendMessage(snap.jid, { text: `⏰ *MASA SEWA HABIS*\n\nSewa *${botName()}* di grup ini sudah berakhir. Bot akan keluar dari grup.\nTerima kasih sudah menyewa!${contact}\n➜ Sewa lagi: ketik .sewa` }).catch((e) => console.error('[sewa] gagal kirim pesan expired:', e.message))
        await sleep(5000)
        if (isActive(find(snap.jid))) continue // diperpanjang owner selama jeda -> batal keluar
        await sock.groupLeave(snap.jid).catch((e) => console.error('[sewa] gagal keluar grup', snap.jid, e.message))
        write(read().filter((v) => v.jid !== snap.jid))
      } else if (left <= 3 * DAY) {
        const daysLeft = Math.ceil(left / DAY)
        if (snap.warnedDays === daysLeft) continue
        const sisa = daysLeft > 1 ? `${daysLeft} Hari` : `${Math.max(1, Math.ceil(left / 3600000))} Jam`
        try {
          await sock.sendMessage(snap.jid, { text: `⚠️ *SEWA SEGERA BERAKHIR*\n\nSisa masa sewa *${botName()}* di grup ini: *${sisa}*.\nPerpanjang sebelum habis supaya bot tidak keluar dari grup.${contact}\n➜ Info harga: ketik .sewa` })
          patch(snap.jid, (r) => { r.warnedDays = daysLeft })
        } catch (e) { console.error('[sewa] gagal kirim pengingat', snap.jid, e.message) }
      }
    }
  } catch (e) { console.error('[sewa] pengecek gagal:', e.message) } finally { busy = false }
}

// ───────── anti culik: bot ditambahkan non-owner ke grup belum sewa -> keluar ─────────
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
  if (String(author).endsWith('@lid') && !authorPn) return // pelaku tidak bisa diverifikasi (LID) -> jangan keluar, jaga-jaga itu owner
  if (author && access.isOwner([author, authorPn].filter(Boolean).map((x) => (typeof x === 'string' ? x : digitsOf(x))))) return
  await new Promise((r) => setTimeout(r, 1500))
  const owner = ownerNum()
  await sock.sendMessage(group, {
    text: `🚨 *ANTI CULIK BOT*\n\nBot *${botName()}* ditambahkan ke grup ini oleh non-owner dan grup belum terdaftar sewa.\nBot akan *keluar sekarang*.\n\n➜ Sewa Bot: ketik .sewa atau hubungi owner${owner ? ' (wa.me/' + owner + ')' : ''}.`
  }).catch(() => {})
  await sock.groupLeave(group).catch((e) => console.error('[sewa] anti culik gagal keluar:', e.message))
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

// ───────── tampilan ─────────
function statusText(rec, groupName) {
  if (!isActive(rec)) return null
  if (isPerm(rec)) return `📊 *STATUS SEWA*\n\n📍 *Grup:* ${groupName}\n📌 *Status:* ♾️ PERMANEN\nℹ️ Grup ini disewa tanpa batas waktu.`
  const ms = rec.expired - Date.now()
  const d = Math.floor(ms / DAY), h = Math.floor((ms % DAY) / 3600000), mn = Math.floor((ms % 3600000) / 60000)
  const bar = Math.round(Math.min(Math.max(d / 30, 0), 1) * 10)
  const level = d < 3 ? '🔴 KRITIS' : d < 7 ? '🟡 WASPADA' : '🟢 AMAN'
  return `📊 *STATUS SEWA*\n\n📍 *Grup:* ${groupName}\n📌 *Status:* ${level}\n⏰ *Sisa Waktu:* ${d} Hari ${h} Jam ${mn} Menit\n📅 *Expired:* ${fmtDate(rec.expired)}\n\n[${'█'.repeat(bar)}${'░'.repeat(10 - bar)}]`
}

const sewaPlugin = {
  platform: 'whatsapp',
  name: 'sewa',
  category: 'store',
  desc: 'Info harga & cara sewa bot untuk grup',
  gate,
  init: attach,
  api: { activate, find, isPerm, isActive, price, rupiah, fmtDate, botName, ownerNum, successText, read, write },
  isActive: (jid) => isActive(find(jid)),

  async run({ sock, m, prefix: p, reply }) {
    const pr = price()
    const owner = ownerNum()
    let teks = `*🛒 SEWA ${String(botName()).toUpperCase()}*\n\n╭─❏ Daftar Harga\n│▣ 1 Bulan: ${rupiah(pr.bulan1)}\n│▣ 3 Bulan: ${rupiah(pr.bulan3)}\n│▣ 6 Bulan: ${rupiah(pr.bulan6)}\n│▣ 12 Bulan: ${rupiah(pr.bulan12)}\n│▣ Permanen: ${rupiah(pr.permanen)}\n╰──────────❏\n`
    teks += m.isGroup ? `\n🛒 Beli sekarang: ketik *${p}buysewa 1* (1 bulan), *${p}buysewa 3*, *6*, *12* atau *permanen* di grup yang mau disewa.` : '\n🛒 Beli: ketik .buysewa <1|3|6|12|permanen> di grup yang mau disewa.'
    teks += owner ? `\n💬 Atau hubungi owner: wa.me/${owner}` : ''
    if (m.isGroup) {
      const st = isFree(m.chat) ? '🆓 Grup ini bebas sewa' : isActive(find(m.chat)) ? 'Aktif ✅' : 'Belum sewa ❌'
      teks += `\n\n📌 Status grup ini: ${st}  (cek detail: ${p}ceksewa)`
    }
    return reply(teks)
  }
}

export default [
  sewaPlugin,

  {
    platform: 'whatsapp', name: 'ceksewa', alias: ['ceksewagc'], category: 'store', group: true,
    desc: 'Cek status & sisa masa sewa grup ini',
    async run({ sock, m, prefix: p, reply }) {
      if (!m.isGroup) return reply('Perintah ini hanya bisa dipakai di grup.')
      if (isFree(m.chat)) return reply('🆓 Grup ini ditandai bebas sewa, tidak perlu sewa.')
      const meta = await sock.groupMetadata(m.chat).catch(() => null)
      const txt = statusText(find(m.chat), meta?.subject || 'Grup')
      if (txt) return reply(txt)
      return reply(`\`⌜ ᴀᴄᴄᴇss ᴅᴇɴɪᴇᴅ ⌟\`\n> ◦  sᴛᴀᴛᴜs : _*grup ini belum terdaftar sewa*_\n> ◦  sᴏʟᴜsɪ : *ketik ${p}sewa untuk info harga*`)
    }
  },

  {
    platform: 'whatsapp', name: 'addsewa', alias: ['addsewagc'], category: 'owner', owner: true,
    desc: 'Tambah sewa grup: .addsewa <hari|permanen> (di grup) atau .addsewa <link> <hari|permanen>',
    async run({ sock, m, args, prefix: p, reply }) {
      if (!args.length) return reply(`Contoh:\n${p}addsewa 30  (di dalam grup)\n${p}addsewa permanen\n${p}addsewa https://chat.whatsapp.com/xxx 30\n\nDurasi: angka = hari, "1b" = 1 bulan (30 hari), "permanen" = tanpa batas.`)
      let target, dur, joinNote = ''
      if (GROUP_LINK.test(args[0])) {
        dur = parseDuration(args[1])
        if (!dur) return reply('❌ Masukkan jumlah hari atau "permanen" setelah link.')
        const code = args[0].match(GROUP_LINK)[1]
        try {
          const id = await sock.groupAcceptInvite(code)
          target = { jid: id, name: '' }
          joinNote = '✅ Bot berhasil join via link'
        } catch {
          try { const info = await sock.groupGetInviteInfo(code); target = { jid: info.id, name: info.subject || '' }; joinNote = '⏳ Bot belum masuk grup (menunggu approve admin)' }
          catch { return reply('❌ Link tidak valid atau bot tidak bisa mengakses info grup.') }
        }
      } else {
        dur = parseDuration(args[0])
        if (!dur) return reply(`Format salah. Contoh: ${p}addsewa 30  atau  ${p}addsewa permanen`)
        if (!m.isGroup) return reply('Pakai di dalam grup, atau sertakan link grup.')
        target = { jid: m.chat, name: '' }
      }
      const meta = await sock.groupMetadata(target.jid).catch(() => null)
      target.name = meta?.subject || target.name
      const { rec, existed } = activate(target.jid, target.name, dur, m.sender)
      const label = dur.permanent ? 'Permanen ♾️' : `${dur.days} Hari`
      const txt = successText(target.name, rec, label)
      await reply(`${txt}${joinNote ? '\n\n' + joinNote : ''}${existed ? '\n(perpanjangan dari sewa yang ada)' : ''}`)
      if (target.jid !== m.chat && !joinNote.includes('menunggu')) await sock.sendMessage(target.jid, { text: txt }).catch(() => {})
    }
  },

  {
    platform: 'whatsapp', name: 'renewsewa', alias: ['renewsewagc', 'perpanjangsewa'], category: 'owner', owner: true,
    desc: 'Perpanjang sewa: .renewsewa [hari] (di grup) atau .renewsewa <link> <hari>',
    async run({ sock, m, args, prefix: p, reply }) {
      let jid, dur
      if (args[0] && GROUP_LINK.test(args[0])) {
        dur = args[1] ? parseDuration(args[1]) : { permanent: false, days: 30 }
        try { jid = (await sock.groupGetInviteInfo(args[0].match(GROUP_LINK)[1])).id } catch { return reply('❌ Link grup tidak valid atau bot tidak punya akses.') }
      } else if (m.isGroup) {
        jid = m.chat
        dur = args[0] ? parseDuration(args[0]) : { permanent: false, days: 30 }
      } else return reply(`Contoh: ${p}renewsewa 30  (di grup)  atau  ${p}renewsewa <link grup> 30`)
      if (!dur) return reply('❌ Format durasi salah. Contoh: 30, 1b, atau permanen.')
      const cur = find(jid)
      const meta = await sock.groupMetadata(jid).catch(() => null)
      const name = meta?.subject || cur?.name || jid
      if (isPerm(cur) && cur.permanent === true) return reply(`ℹ️ Grup "${name}" sudah berstatus ♾️ PERMANEN, tidak perlu diperpanjang.`)
      const { rec } = activate(jid, name, dur, m.sender)
      return reply(`✅ *RENEWAL BERHASIL*\n\n👥 *Grup:* ${name}\n⏱️ *Durasi:* ${dur.permanent ? 'Permanen ♾️' : dur.days + ' Hari'}\n📅 *Expired Baru:* ${isPerm(rec) ? 'Selamanya ♾️' : fmtDate(rec.expired)}`)
    }
  },

  {
    platform: 'whatsapp', name: 'delsewa', alias: ['delsewagc'], category: 'owner', owner: true,
    desc: 'Hapus sewa grup: .delsewa <no|id|link> (kosong = grup ini)',
    async run({ sock, m, args, prefix: p, reply }) {
      const list = read()
      let jid = null
      if (args[0]) {
        if (/^\d{1,3}$/.test(args[0])) jid = list.filter(isActive)[Number(args[0]) - 1]?.jid
        else jid = (await resolveGroup(sock, args[0]).catch(() => null))?.jid
        if (!jid) return reply(`Grup tidak ditemukan. Lihat nomor dengan ${p}listsewa`)
      } else if (m.isGroup) jid = m.chat
      else return reply(`Pakai di dalam grup, atau sertakan nomor / id / link.\nContoh: ${p}delsewa 1`)
      const next = list.filter((v) => v.jid !== jid)
      if (next.length === list.length) return reply('❌ Grup itu tidak ada di database sewa.')
      write(next)
      const meta = await sock.groupMetadata(jid).catch(() => null)
      return reply(`✅ *Sewa untuk grup "${meta?.subject || jid}" telah dihapus!*`)
    }
  },

  {
    platform: 'whatsapp', name: 'listsewa', alias: ['listsewagc'], category: 'owner', owner: true,
    desc: 'Daftar grup yang sedang sewa bot',
    async run({ sock, reply }) {
      const active = read().filter(isActive)
      if (!active.length) return reply('❌ Belum ada grup yang menyewa bot.')
      let all = {}
      try { all = await sock.groupFetchAllParticipating() } catch {}
      const now = Date.now()
      let t = `📋 *DAFTAR SEWA BOT*\n\nTotal: ${active.length} grup aktif\n\n`
      active.forEach((r, i) => {
        const nm = all[r.jid]?.subject || r.name || r.jid
        if (isPerm(r)) return void (t += `${i + 1}. ${nm}\n   📅 Exp: ♾️ Permanen\n\n`)
        const ms = r.expired - now
        t += `${i + 1}. ${nm}\n   📅 Exp: ${new Date(r.expired).toLocaleDateString('id-ID', { timeZone: tz() })} (${Math.floor(ms / DAY)}h ${Math.floor((ms % DAY) / 3600000)}j)\n\n`
      })
      return reply(t.trim())
    }
  },

  {
    platform: 'whatsapp', name: 'setsewa', category: 'owner', owner: true,
    desc: 'Atur sistem sewa: on|off, harga, anticulik, bebas',
    async run({ m, args, prefix: p, reply }) {
      const sub = String(args[0] || '').toLowerCase()
      const onOff = (v) => /^(on|aktif|1|true|enable)$/.test(v) ? true : /^(off|mati|nonaktif|0|false|disable)$/.test(v) ? false : null
      if (!sub) {
        const pr = price()
        return reply(`\`⌜ SISTEM SEWA GRUP ⌟\`\n> ◦ *Status :* ${systemOn() ? '✅ AKTIF (grup wajib sewa)' : '❌ NONAKTIF (bebas dipakai semua grup)'}\n> ◦ *Anti culik :* ${antiCulikOn() ? '✅ ON' : '❌ OFF'}\n> ◦ *Grup bebas sewa :* ${freeGroups().length}\n> ◦ *Harga :* 1b ${rupiah(pr.bulan1)} • 3b ${rupiah(pr.bulan3)} • 6b ${rupiah(pr.bulan6)} • 12b ${rupiah(pr.bulan12)} • permanen ${rupiah(pr.permanen)}\n\n*Penggunaan:*\n> ◦ ${p}setsewa on / off\n> ◦ ${p}setsewa anticulik on / off\n> ◦ ${p}setsewa harga <1|3|6|12|permanen> <nominal>\n> ◦ ${p}setsewa bebas  (jadikan grup ini bebas sewa / batalkan)\n\n⚠️ Saat ON, grup yang belum sewa tidak dilayani (owner tetap bisa).`)
      }
      if (onOff(sub) !== null) {
        const v = onOff(sub); config.set('sewaSystem', v)
        return reply(v ? `✅ *Sistem Sewa AKTIF*\nBot hanya melayani grup yang sudah sewa. Daftarkan grup dengan ${p}addsewa.` : '✅ *Sistem Sewa NONAKTIF*\nBot bisa dipakai di semua grup tanpa sewa.')
      }
      if (sub === 'anticulik') {
        const v = onOff(String(args[1] || '').toLowerCase())
        if (v === null) return reply(`Contoh: ${p}setsewa anticulik on`)
        config.set('sewaAntiCulik', v)
        return reply(`✅ Anti culik ${v ? 'AKTIF — bot keluar sendiri kalau ditambahkan non-owner ke grup belum sewa (butuh sistem sewa ON).' : 'NONAKTIF.'}`)
      }
      if (sub === 'bebas' || sub === 'free') {
        if (!m.isGroup) return reply('Pakai di dalam grup yang mau dibebaskan dari sewa.')
        const cur = freeGroups()
        const next = cur.includes(m.chat) ? cur.filter((j) => j !== m.chat) : [...cur, m.chat]
        config.set('sewaFreeGroups', next)
        return reply(next.includes(m.chat) ? '🆓 Grup ini sekarang *bebas sewa* (tidak diblok & tidak ditinggalkan bot).' : '↩️ Grup ini tidak lagi bebas sewa.')
      }
      if (sub === 'harga' || sub === 'price') {
        const map = { 1: 'bulan1', 3: 'bulan3', 6: 'bulan6', 12: 'bulan12', permanen: 'permanen', perm: 'permanen' }
        const key = map[String(args[1] || '').toLowerCase()]
        const val = Number(String(args[2] || '').replace(/\D/g, ''))
        if (!key || !val) return reply(`Contoh: ${p}setsewa harga 1 15000\n${p}setsewa harga permanen 200000`)
        config.set('sewaHarga', { ...price(), [key]: val })
        return reply(`✅ Harga ${key === 'permanen' ? 'permanen' : key.replace('bulan', '') + ' bulan'} diubah ke ${rupiah(val)}.`)
      }
      return reply(`Perintah tidak dikenal. Ketik ${p}setsewa untuk bantuan.`)
    }
  }
]
