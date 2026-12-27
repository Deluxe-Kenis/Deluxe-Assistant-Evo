// .jaga (ringkasan) | .antifoto on/off dst | .warn .unwarn .listwarn | .blacklist .unblacklist .listblacklist
import mod from '../../lib/group/moderation.js'
import shield from '../../lib/group/shield.js'
import access from '../../lib/access.js'

const TOGGLES = Object.keys(shield.FEATURES)
const PRESET = ['antivirtex', 'antitagall', 'antipromosi', 'antikudeta']
const WARN_LIMIT = 3

export default {
  platform: 'whatsapp',
  name: 'jaga',
  command: ['jaga', ...TOGGLES, 'warn', 'unwarn', 'listwarn', 'blacklist', 'unblacklist', 'listblacklist'],
  multi: true,
  category: 'group',
  group: true,
  desc: 'Penjaga grup',
  descs: {
    jaga: 'Status penjaga (.jaga on = paket dasar)',
    ...Object.fromEntries(TOGGLES.map((k) => [k, shield.FEATURES[k] + ' (on/off)'])),
    warn: `Peringatan, ${WARN_LIMIT}x = kick`,
    unwarn: 'Hapus peringatan',
    listwarn: 'Daftar peringatan',
    blacklist: 'Keluarkan & tolak kalau masuk lagi',
    unblacklist: 'Buka blacklist',
    listblacklist: 'Daftar blacklist'
  },
  init(sock) { shield.attach(sock) },

  async run({ sock, m, command, args, text, reply, isOwner, prefix }) {
    const check = await mod.requireAdmin(sock, m, isOwner)
    if (check.error) return reply(`❌ ${check.error}`)
    const { meta, botAdmin } = check
    const note = botAdmin ? '' : '\n\n⚠️ Jadikan bot admin, kalau tidak penjaga tidak bekerja.'
    const sub = String(args[0] || '').toLowerCase()

    if (command === 'jaga') {
      if (sub === 'on' || sub === 'off') shield.set(m.chat, Object.fromEntries((sub === 'on' ? PRESET : TOGGLES).map((k) => [k, sub === 'on'])))
      const cfg = shield.get(m.chat)
      const rows = TOGGLES.map((k) => `${cfg[k] ? '🟢' : '⚪'} ${prefix}${k} — ${shield.FEATURES[k]}`)
      return reply(`*PENJAGA GRUP*\n\n${rows.join('\n')}\n\n${prefix}jaga on = nyalakan ${PRESET.join(', ')}\n${prefix}jaga off = matikan semua di atas\nLainnya: ${prefix}antilinkgc ${prefix}antilinkch ${prefix}antilinkall ${prefix}antispam ${prefix}antitoxic ${prefix}antiswgc ${prefix}mute${note}`)
    }
    if (TOGGLES.includes(command)) {
      if (sub !== 'on' && sub !== 'off') return reply(`${shield.FEATURES[command]}: ${shield.get(m.chat)[command] ? 'aktif' : 'nonaktif'}\nPakai ${prefix}${command} on/off`)
      shield.set(m.chat, { [command]: sub === 'on' })
      return reply(`✅ ${command} ${sub === 'on' ? 'aktif' : 'nonaktif'}.${note}`)
    }

    const warns = { ...mod.getRaw(m.chat, 'warns', {}) }
    const blacklist = mod.getRaw(m.chat, 'blacklist', [])
    const list = (title, rows, mentions) => sock.sendMessage(m.chat, { text: `*${title}*\n\n${rows.join('\n') || 'Kosong.'}`, mentions }, { quoted: m.msg })
    if (command === 'listwarn') return list('PERINGATAN', Object.entries(warns).map(([n, c]) => `@${n}: ${c}/${WARN_LIMIT}`), Object.keys(warns).map((n) => n + '@s.whatsapp.net'))
    if (command === 'listblacklist') return list('BLACKLIST', blacklist.map((n) => '@' + n), blacklist.map((n) => n + '@s.whatsapp.net'))

    const target = mod.targetsOf(m, args)[0]
    if (!target) return reply(`Tag, reply, atau tulis nomornya.\nContoh: ${prefix}${command} @user`)
    const wanted = mod.num(target)
    const p = (meta.participants || []).find((x) => [x.id, x.lid, x.phoneNumber].filter(Boolean).map(mod.num).includes(wanted))
    const jid = p?.id || target
    // simpan nomor HP kalau diketahui, supaya tetap cocok saat dia masuk lagi
    const key = mod.num(p?.phoneNumber || jid)
    const keys = [...new Set([key, mod.num(jid), wanted])]
    const say = (t) => sock.sendMessage(m.chat, { text: t, mentions: [jid] }, { quoted: m.msg })

    if (command === 'unwarn') { keys.forEach((k) => delete warns[k]); mod.setRaw(m.chat, 'warns', warns); { const wl = { ...mod.getRaw(m.chat, 'warnlog', {}) }; keys.forEach((k) => delete wl[k]); mod.setRaw(m.chat, 'warnlog', wl) } return say(`✅ Peringatan @${mod.num(jid)} dihapus.`) }
    if (command === 'unblacklist') { mod.setRaw(m.chat, 'blacklist', blacklist.filter((n) => !keys.includes(n))); return say(`✅ @${mod.num(jid)} dihapus dari blacklist.`) }

    const protectedIds = [jid, p?.lid, p?.phoneNumber].filter(Boolean)
    const botNums = [sock.user?.id, sock.user?.lid].filter(Boolean).map(mod.num)
    if (p?.admin || access.isOwner(protectedIds) || protectedIds.some((x) => botNums.includes(mod.num(x)))) return say('❌ Admin, owner, dan bot tidak bisa.')
    const kick = async () => !!p && botAdmin && sock.groupParticipantsUpdate(m.chat, [jid], 'remove').then(() => true).catch(() => false)

    if (command === 'blacklist') {
      mod.setRaw(m.chat, 'blacklist', [...new Set([...blacklist, ...keys])])
      const out = await kick()
      return say(`⛔ @${mod.num(jid)} di-blacklist.${out ? ' Sudah dikeluarkan.' : ''}${note}`)
    }
    const count = (warns[key] || 0) + 1
    const reasonTxt = text.replace(/@?\d{5,}/g, '').trim()
    const wlog = { ...mod.getRaw(m.chat, 'warnlog', {}) }
    wlog[key] = [...(wlog[key] || []), { reason: reasonTxt, name: m.pushName || 'Admin', time: Date.now() }].slice(-10)
    if (count >= WARN_LIMIT && await kick()) { delete warns[key]; delete wlog[key]; mod.setRaw(m.chat, 'warns', warns); mod.setRaw(m.chat, 'warnlog', wlog); return say(`🚫 @${mod.num(jid)} dikeluarkan setelah ${WARN_LIMIT} peringatan.`) }
    warns[key] = count
    mod.setRaw(m.chat, 'warns', warns)
    mod.setRaw(m.chat, 'warnlog', wlog)
    return say(`⚠️ @${mod.num(jid)} peringatan ${count}/${WARN_LIMIT}.${text.replace(/@?\d{5,}/g, '').trim() ? `\nAlasan: ${text.replace(/@?\d{5,}/g, '').trim()}` : ''}${note}`)
  }
}
