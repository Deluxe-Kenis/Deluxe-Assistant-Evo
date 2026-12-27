// Admin tools grup (diport dari reze). Logika slowmode/mutegc/votekick di lib/group/admintools.js.
//   .slowmode  .mutegc/.unmutegc  .setname  .setdesc  .setppgc  .delppgc  .getppgc  .listadmin
//   .pinchat  .spamtag  .votekick + .vk  .swapadmin (owner)  .kickall (owner)  .siapa  .randomtag  .undi
import mod from '../../lib/group/moderation.js'
import tools from '../../lib/group/admintools.js'
import access from '../../lib/access.js'

const { PRESETS, num, find, isAdmin } = tools
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const shuffle = (a) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]] } return r }
const pick = (a) => a[Math.floor(Math.random() * a.length)]
const OPEN_FOR_MEMBERS = new Set(['getppgc', 'ppgc', 'listadmin', 'adminlist', 'admins', 'tagadmin', 'siapa', 'siapayang', 'randomtag', 'acakmember', 'undi', 'arisan', 'vk'])
const OWNER_ONLY = new Set(['swapadmin', 'tukaradmin', 'kickall', 'removeall'])

const kickAllSession = new Map() // grup -> { by, expire }

const DESC = {
  slowmode: 'Batasi kecepatan chat member (.slowmode on 30 / onlycommand 30 / off)',
  mutegc: 'Kunci command bot: hanya admin & owner yang bisa pakai',
  unmutegc: 'Buka kunci command bot',
  setname: 'Ganti nama grup',
  setdesc: 'Ganti deskripsi grup',
  setppgc: 'Ganti foto grup (kirim/reply gambar)',
  delppgc: 'Hapus foto grup',
  getppgc: 'Ambil foto grup',
  listadmin: 'Daftar & tag admin grup',
  pinchat: 'Pin pesan (reply pesan, opsional jumlah jam)',
  spamtag: 'Tag member berkali-kali (.spamtag @user | 5 teks)',
  votekick: 'Mulai voting kick member (.votekick @user [jumlah suara])',
  vk: 'Beri suara untuk votekick yang sedang berjalan',
  swapadmin: 'Turunkan semua admin, jadikan owner bot admin (owner)',
  kickall: 'Keluarkan semua member non-admin (owner, perlu konfirmasi)',
  siapa: 'Pilih member acak (.siapa yang paling ...)',
  randomtag: 'Tag N member acak',
  undi: 'Undi pemenang acak (.undi [jumlah] [hadiah])'
}

export default {
  platform: 'whatsapp',
  name: 'slowmode',
  command: ['slowmode', 'slow', 'setslowmode', 'mutegc', 'blockbot', 'lockbot', 'unmutegc', 'unblockbot', 'unlockbot',
    'setname', 'setnamegc', 'setdesc', 'setdeskripsi', 'setppgc', 'setfotogc', 'delppgc', 'hapusppgc', 'getppgc', 'ppgc',
    'listadmin', 'adminlist', 'admins', 'tagadmin', 'pinchat', 'pinmsg', 'spamtag', 'spammention',
    'votekick', 'vkick', 'vk', 'swapadmin', 'tukaradmin', 'kickall', 'removeall', 'siapa', 'siapayang', 'randomtag', 'acakmember', 'undi', 'arisan'],
  multi: true,
  hidden: ['slow', 'setslowmode', 'blockbot', 'lockbot', 'unblockbot', 'unlockbot', 'setnamegc', 'setdeskripsi', 'setfotogc', 'hapusppgc', 'ppgc', 'adminlist', 'admins', 'tagadmin', 'pinmsg', 'spammention', 'vkick', 'tukaradmin', 'removeall', 'siapayang', 'acakmember', 'arisan'],
  category: 'group',
  group: true,
  desc: 'Admin tools grup',
  descs: { ...DESC, slow: DESC.slowmode },

  async run({ sock, m, command, args, text, reply, isOwner, prefix, mess }) {
    const ownerOnly = OWNER_ONLY.has(command)
    if (ownerOnly && !isOwner) return reply(mess.owner)

    const open = OPEN_FOR_MEMBERS.has(command)
    let meta, botAdmin
    if (open) {
      meta = await sock.groupMetadata(m.chat).catch(() => null)
      if (!meta) return reply('❌ Gagal mengambil metadata grup.')
      botAdmin = isAdmin(find(meta, [sock.user?.id, sock.user?.lid]))
    } else {
      const check = await mod.requireAdmin(sock, m, isOwner)
      if (check.error) return reply(`❌ ${check.error}`)
      ;({ meta, botAdmin } = check)
    }
    const needBot = () => (botAdmin ? null : reply('❌ Bot harus jadi admin grup dulu.'))
    const botIds = [sock.user?.id, sock.user?.lid]
    const botNums = botIds.filter(Boolean).map(num)
    const sub = String(args[0] || '').toLowerCase()
    const say = (t, mentions = []) => sock.sendMessage(m.chat, { text: t, mentions }, { quoted: m.msg })

    // ── slowmode ──
    if (['slowmode', 'slow', 'setslowmode'].includes(command)) {
      const sm = tools.get(m.chat, 'slowmode', { on: false, delay: 30, mode: 'all' })
      if (!sub || sub === 'status') {
        return reply(`*SLOWMODE*\nStatus: ${sm.on ? `aktif (${sm.delay} detik, mode ${sm.mode})` : 'nonaktif'}\n\n${prefix}slowmode on 30 — semua pesan dibatasi\n${prefix}slowmode onlycommand 30 — hanya command bot\n${prefix}slowmode off\nPreset: ${Object.entries(PRESETS).map(([k, v]) => `${k} (${v}d)`).join(', ')}\nAdmin & owner tidak terpengaruh.${botAdmin ? '' : '\n\n⚠️ Jadikan bot admin, kalau tidak slowmode tidak bekerja.'}`)
      }
      if (sub === 'off') { tools.set(m.chat, 'slowmode', { ...sm, on: false }); return reply('✅ Slowmode dinonaktifkan.') }
      let mode = 'all'
      let arg = args[1]
      if (sub === 'onlycommand' || sub === 'oc') mode = 'onlycommand'
      else if (PRESETS[sub]) { arg = sub; if (['onlycommand', 'oc'].includes(String(args[1] || '').toLowerCase())) mode = 'onlycommand' }
      else if (/^\d+$/.test(sub)) arg = sub
      else if (sub !== 'on' && sub !== 'set') return reply(`Pakai ${prefix}slowmode on 30 atau ${prefix}slowmode onlycommand 30`)
      const delay = PRESETS[String(arg || '').toLowerCase()] || parseInt(arg, 10) || 30
      if (delay < 5 || delay > 600) return reply('❌ Delay harus 5–600 detik.')
      tools.set(m.chat, 'slowmode', { on: true, delay, mode })
      return reply(`✅ Slowmode aktif: ${delay} detik, mode ${mode === 'all' ? 'semua pesan' : 'hanya command'}.${botAdmin ? '' : '\n\n⚠️ Jadikan bot admin, kalau tidak slowmode tidak bekerja.'}`)
    }

    // ── mutegc ──
    if (['mutegc', 'blockbot', 'lockbot'].includes(command)) {
      tools.set(m.chat, 'mutegc', true)
      return reply('🔒 Command bot dikunci: hanya admin grup & owner yang bisa memakai bot di sini.\nBuka dengan ' + prefix + 'unmutegc')
    }
    if (['unmutegc', 'unblockbot', 'unlockbot'].includes(command)) {
      tools.set(m.chat, 'mutegc', false)
      return reply('🔓 Command bot dibuka untuk semua member.')
    }

    // ── info grup ──
    if (['setname', 'setnamegc'].includes(command)) {
      if (!text) return reply(`Tulis nama grup baru.\nContoh: ${prefix}setname Grup Keren`)
      if (text.length > 100) return reply('❌ Nama grup maksimal 100 karakter.')
      const gate = needBot(); if (gate) return gate
      await sock.groupUpdateSubject(m.chat, text)
      return reply(`✅ Nama grup diubah:\n${meta.subject} → ${text}`)
    }
    if (['setdesc', 'setdeskripsi'].includes(command)) {
      if (!text) return reply(`Tulis deskripsi baru.\nContoh: ${prefix}setdesc Dilarang spam`)
      const gate = needBot(); if (gate) return gate
      await sock.groupUpdateDescription(m.chat, text)
      return reply(`✅ Deskripsi grup diubah (${text.length} karakter).`)
    }
    if (['setppgc', 'setfotogc'].includes(command)) {
      const src = m.isImage ? m : m.quoted?.type === 'imageMessage' ? m.quoted : null
      if (!src) return reply(`Kirim atau reply gambar dengan caption ${prefix}${command}`)
      const gate = needBot(); if (gate) return gate
      try { await sock.updateProfilePicture(m.chat, await src.download()); return reply('✅ Foto grup diganti.') } catch (e) { return reply(`❌ Gagal mengganti foto grup: ${e.message}`) }
    }
    if (['delppgc', 'hapusppgc'].includes(command)) {
      const gate = needBot(); if (gate) return gate
      try { await sock.removeProfilePicture(m.chat); return reply('✅ Foto grup dihapus.') } catch (e) { return reply(`❌ Gagal menghapus foto grup: ${e.message}`) }
    }
    if (['getppgc', 'ppgc'].includes(command)) {
      let url
      try { url = await sock.profilePictureUrl(m.chat, 'image') } catch {}
      if (!url) return reply('Grup ini belum punya foto.')
      return sock.sendMessage(m.chat, { image: { url }, caption: `Foto grup *${meta.subject}*` }, { quoted: m.msg })
    }
    if (['listadmin', 'adminlist', 'admins', 'tagadmin'].includes(command)) {
      const admins = meta.participants.filter((p) => p.admin)
      const rows = admins.map((p, i) => `${i + 1}. @${num(p.phoneNumber || p.id)}${p.admin === 'superadmin' ? ' ♕' : ''}`)
      return say(`*ADMIN ${meta.subject}* (${admins.length})${text ? `\n${text}` : ''}\n\n${rows.join('\n')}`, admins.map((p) => p.id))
    }

    // ── pin ──
    if (['pinchat', 'pinmsg'].includes(command)) {
      if (!m.quoted?.id) return reply(`Reply pesan yang mau di-pin.\nContoh: ${prefix}pinchat 24 (jam, default 24, maks 720)`)
      const gate = needBot(); if (gate) return gate
      const hours = Math.min(Math.max(parseInt(args[0], 10) || 24, 1), 720)
      try {
        await sock.sendMessage(m.chat, { pin: { remoteJid: m.chat, fromMe: false, id: m.quoted.id, participant: m.quoted.sender || undefined }, type: 1, time: hours * 3600 })
        return reply(`📌 Pesan di-pin selama ${hours} jam.`)
      } catch (e) { return reply(`❌ Gagal mem-pin pesan: ${e.message}`) }
    }

    // ── spamtag ──
    if (['spamtag', 'spammention'].includes(command)) {
      const target = (m.contextInfo?.mentionedJid || [])[0] || m.quoted?.sender
      if (!target) return reply(`Tag atau reply target.\nContoh: ${prefix}spamtag @user | 5 halo`)
      if (botNums.includes(num(target))) return reply('❌ Bot tidak bisa di-spam.')
      let count = 3
      let msgText = ''
      const body = text.replace(/@\d+/g, '').trim()
      if (body.includes('|')) {
        const after = body.split('|').slice(1).join('|').trim()
        const first = after.split(/\s+/)[0]
        if (first && /^\d+$/.test(first)) { count = Math.min(Math.max(parseInt(first, 10), 1), 10); msgText = after.slice(first.length).trim() }
        else if (first) return reply('❌ Jumlah harus angka setelah | (maksimal 10).')
      } else msgText = body
      for (let i = 0; i < count; i++) {
        await sock.sendMessage(m.chat, { text: `@${num(target)} ${msgText}`.trim(), mentions: [target] })
        if (i < count - 1) await sleep(800)
      }
      return
    }

    // ── votekick ──
    if (['votekick', 'vkick'].includes(command)) {
      const gate = needBot(); if (gate) return gate
      const target = mod.targetsOf(m, args)[0]
      if (!target) return reply(`Tag atau reply target.\nContoh: ${prefix}votekick @user 3`)
      const p = find(meta, [target])
      if (!p) return reply('❌ Target tidak ada di grup ini.')
      const pids = [p.id, p.lid, p.phoneNumber].filter(Boolean)
      if (isAdmin(p) || access.isOwner(pids) || pids.some((x) => botNums.includes(num(x)))) return reply('❌ Admin, owner, dan bot tidak bisa di-votekick.')
      const threshold = Math.max(2, parseInt(args.find((a) => /^\d{1,2}$/.test(a)), 10) || 3)
      tools.votes.set(m.chat, { target: p.id, targetNums: pids.map(num), threshold, voters: new Set(), expire: Date.now() + tools.VOTE_TTL })
      return say(`🗳️ *VOTEKICK* @${num(p.phoneNumber || p.id)}\nButuh *${threshold}* suara. Ketik *${prefix}vk* untuk setuju (berlaku 10 menit).`, [p.id])
    }
    if (command === 'vk') {
      const v = tools.getVote(m.chat)
      if (!v) return reply(`Tidak ada votekick yang berjalan. Admin bisa memulai dengan ${prefix}votekick @user`)
      const me = num(m.sender)
      if (v.targetNums.includes(me)) return reply('❌ Target tidak bisa ikut voting.')
      if (v.voters.has(me)) return reply('Kamu sudah memberi suara.')
      v.voters.add(me)
      if (v.voters.size < v.threshold) return reply(`✅ Suara masuk: ${v.voters.size}/${v.threshold}`)
      tools.votes.delete(m.chat)
      if (!botAdmin) return reply(`Suara cukup (${v.threshold}), tapi bot bukan admin sehingga tidak bisa mengeluarkan.`)
      try {
        await sock.groupParticipantsUpdate(m.chat, [v.target], 'remove')
        return say(`🚪 @${num(v.target)} dikeluarkan lewat voting (${v.threshold} suara).`, [v.target])
      } catch (e) { return reply(`❌ Gagal mengeluarkan: ${e.message}`) }
    }

    // ── swapadmin (owner) ──
    if (['swapadmin', 'tukaradmin'].includes(command)) {
      const gate = needBot(); if (gate) return gate
      const owners = meta.participants.filter((p) => access.isOwner([p.id, p.lid, p.phoneNumber].filter(Boolean)))
      if (!owners.length) return reply('❌ Tidak ada owner bot di grup ini, swapadmin dibatalkan.')
      const ownerIds = new Set(owners.map((p) => p.id))
      const protectedNums = new Set([...botNums, num(meta.owner), num(meta.ownerPn)].filter(Boolean))
      const toDemote = meta.participants.filter((p) => isAdmin(p) && p.admin !== 'superadmin' && !ownerIds.has(p.id) && !idsOfNums(p).some((x) => protectedNums.has(x))).map((p) => p.id)
      const toPromote = owners.filter((p) => !isAdmin(p)).map((p) => p.id)
      if (toDemote.length) await sock.groupParticipantsUpdate(m.chat, toDemote, 'demote').catch((e) => console.error('[swapadmin]', e.message))
      if (toPromote.length) await sock.groupParticipantsUpdate(m.chat, toPromote, 'promote').catch((e) => console.error('[swapadmin]', e.message))
      return say(`✅ *SWAP ADMIN*\nDiturunkan: ${toDemote.length ? toDemote.map((j) => '@' + num(j)).join(', ') : '-'}\nOwner jadi admin: ${owners.map((p) => '@' + num(p.id)).join(', ')}\n\nPembuat grup dan bot tidak diturunkan.`, [...toDemote, ...owners.map((p) => p.id)])
    }

    // ── kickall (owner, dua langkah) ──
    if (['kickall', 'removeall'].includes(command)) {
      const gate = needBot(); if (gate) return gate
      const now = Date.now()
      const ses = kickAllSession.get(m.chat)
      if (sub === 'batal' || sub === 'cancel') { kickAllSession.delete(m.chat); return reply('✅ Kickall dibatalkan.') }
      if (sub !== 'confirm' && sub !== 'ya') {
        kickAllSession.set(m.chat, { by: num(m.sender), expire: now + 60e3 })
        return reply(`⚠️ *KICKALL*\nSemua member non-admin akan dikeluarkan.\nKetik *${prefix}kickall confirm* dalam 60 detik untuk lanjut, atau *${prefix}kickall batal*.`)
      }
      if (!ses || ses.expire < now) { kickAllSession.delete(m.chat); return reply(`Sesi tidak ada / kedaluwarsa. Mulai lagi dengan ${prefix}kickall`) }
      if (ses.by !== num(m.sender)) return reply('❌ Konfirmasi harus dari orang yang memulai.')
      kickAllSession.delete(m.chat)
      const targets = meta.participants.filter((p) => !p.admin && !idsOfNums(p).some((x) => botNums.includes(x))).map((p) => p.id)
      if (!targets.length) return reply('Tidak ada member non-admin untuk dikeluarkan.')
      await reply(`⏳ Mengeluarkan ${targets.length} member...`)
      let ok = 0
      for (let i = 0; i < targets.length; i += 30) {
        const batch = targets.slice(i, i + 30)
        const res = await sock.groupParticipantsUpdate(m.chat, batch, 'remove').catch(() => [])
        ok += res.filter((r) => String(r.status) === '200').length
        if (i + 30 < targets.length) await sleep(1500)
      }
      return reply(`✅ Selesai: ${ok}/${targets.length} member dikeluarkan.`)
    }

    // ── seru-seruan ──
    const members = meta.participants.map((p) => p.id).filter((j) => !botNums.includes(num(j)))
    if (['siapa', 'siapayang'].includes(command)) {
      if (!text) return reply(`Contoh: ${prefix}siapa yang paling sering telat?`)
      const j = pick(members)
      return say(`🎯 *SIAPA YANG PALING...*\n\n❓ ${text.replace(/^yang\s+/i, '')}\n\n${pick(['Menurut ramalan bot,', 'Setelah dihitung teliti,', 'Tidak diragukan lagi,'])} jawabannya @${num(j)}\n_Bercanda ya, jangan baper!_`, [j])
    }
    if (['randomtag', 'acakmember'].includes(command)) {
      const n = Math.max(1, Math.min(15, parseInt(args[0], 10) || 3))
      const sel = shuffle(members).slice(0, n)
      return say(`🎲 *${sel.length} MEMBER TERPILIH*\n\n${sel.map((j, i) => `${i + 1}. @${num(j)}`).join('\n')}`, sel)
    }
    if (['undi', 'arisan'].includes(command)) {
      const rest = args.slice()
      let n = 1
      if (/^\d+$/.test(rest[0] || '')) n = Math.min(Math.max(Number(rest.shift()), 1), 10)
      const prize = rest.join(' ').trim()
      if (!members.length) return reply('Tidak ada member untuk diundi.')
      const winners = shuffle(members).slice(0, n)
      return say(`✨ *HASIL UNDIAN*${prize ? `\nHadiah: *${prize}*` : ''}\n\n${winners.map((w, i) => `${i + 1}. @${num(w)}`).join('\n')}\n\n_Dari ${members.length} member_`, winners)
    }
  }
}

function idsOfNums(p) { return [p?.id, p?.lid, p?.jid, p?.phoneNumber].filter(Boolean).map(num) }
