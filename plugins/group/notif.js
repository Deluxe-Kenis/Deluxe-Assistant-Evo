// Jadwal & notif (diport dari reze). Logika di lib/group/notif.js.
//   Grup : .notifsholat  .notifopen  .notifclose  .notifpromote  .notifdemote  .notifultah  .ultah
//   Semua chat: .notifmakan  .notiftidur  .setultah  .autosholat (owner)
import mod from '../../lib/group/moderation.js'
import notif from '../../lib/group/notif.js'

const init = (sock) => { notif.attach(sock); notif.startScheduler() }
const onoff = (v) => (v ? '🟢 aktif' : '⚪ nonaktif')

const TOGGLES = {
  notifopen: { key: 'open', label: 'Notif grup dibuka' },
  notifopengroup: { key: 'open', label: 'Notif grup dibuka' },
  notifclose: { key: 'close', label: 'Notif grup ditutup' },
  notifclosegroup: { key: 'close', label: 'Notif grup ditutup' },
  notifpromote: { key: 'promote', label: 'Notif member jadi admin' },
  notifdemote: { key: 'demote', label: 'Notif admin diturunkan' },
  notifultah: { key: 'ultah', label: 'Ucapan ulang tahun otomatis (07:00 WIB)' }
}

// ── plugin 1: khusus grup ──
const groupPlugin = {
  platform: 'whatsapp',
  name: 'notifsholat',
  command: ['notifsholat', 'notifsolat', ...Object.keys(TOGGLES), 'ultah', 'ulangtahun', 'birthday'],
  multi: true,
  hidden: ['notifsolat', 'notifopengroup', 'notifclosegroup', 'ulangtahun', 'birthday'],
  category: 'group',
  group: true,
  desc: 'Notif & jadwal grup',
  descs: {
    notifsholat: 'Notif adzan di grup ini (on/off)',
    notifopen: 'Umumkan saat grup dibuka (on/off)',
    notifclose: 'Umumkan saat grup ditutup (on/off)',
    notifpromote: 'Umumkan saat ada yang jadi admin (on/off)',
    notifdemote: 'Umumkan saat admin diturunkan (on/off)',
    notifultah: 'Ucapan ulang tahun member otomatis (on/off)',
    ultah: 'Daftar ulang tahun member terdekat'
  },
  init,

  async run({ sock, m, command, args, reply, isOwner, prefix }) {
    if (['ultah', 'ulangtahun', 'birthday'].includes(command)) {
      const meta = await sock.groupMetadata(m.chat).catch(() => null)
      if (!meta) return reply('❌ Gagal mengambil metadata grup.')
      const nums = meta.participants.flatMap((p) => [p.id, p.lid, p.phoneNumber]).filter(Boolean).map(notif.num)
      const rows = notif.upcoming([...new Set(nums)], 10)
      if (!rows.length) return reply(`Belum ada member yang menyimpan ulang tahun.\nSimpan milikmu: ${prefix}setultah 17-08`)
      const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
      const lines = rows.map((r) => `${r.left === 0 ? '🎂' : '•'} @${r.n} — ${r.d} ${BULAN[r.m - 1]}${r.y ? ` • ${r.year - r.y} th` : ''} ${r.left === 0 ? '*HARI INI!*' : `(${r.left} hari lagi)`}`)
      return sock.sendMessage(m.chat, { text: `🎂 *ULANG TAHUN TERDEKAT*\n\n${lines.join('\n')}`, mentions: rows.map((r) => `${r.n}@s.whatsapp.net`) }, { quoted: m.msg })
    }

    const check = await mod.requireAdmin(sock, m, isOwner)
    if (check.error) return reply(`❌ ${check.error}`)
    const sub = String(args[0] || '').toLowerCase()

    if (command === 'notifsholat' || command === 'notifsolat') {
      const cfg = notif.load().sholat
      if (sub === 'on' || sub === 'off') {
        notif.setGroup(m.chat, { sholat: sub === 'on' })
        return reply(`✅ Notif sholat grup ini ${sub === 'on' ? 'diaktifkan' : 'dimatikan'}.${cfg.on ? '' : '\n\n⚠️ Fitur global masih mati. Owner perlu menyalakan dengan ' + prefix + 'autosholat on.'}`)
      }
      return reply(`*NOTIF SHOLAT*\nGlobal (owner): ${onoff(cfg.on)}\nGrup ini: ${onoff(notif.sholatEnabled(m.chat))}\nKota: ${cfg.city.nama}\n\n${prefix}notifsholat on/off\nBot mengirim audio adzan dan gambar saat masuk waktu sholat.`)
    }

    const t = TOGGLES[command]
    const cur = !!notif.gcfg(m.chat)[t.key]
    if (sub === 'on' || sub === 'off') {
      notif.setGroup(m.chat, { [t.key]: sub === 'on' })
      return reply(`✅ ${t.label}: ${sub === 'on' ? 'aktif' : 'nonaktif'}.`)
    }
    return reply(`*${t.label.toUpperCase()}*\nStatus: ${onoff(cur)}\n\n${prefix}${command} on/off`)
  }
}

// ── plugin 2: bisa di grup maupun chat pribadi ──
function reminderPlugin() {
  const kinds = { notifmakan: { kind: 'makan', name: 'MAKAN' }, notiftidur: { kind: 'tidur', name: 'TIDUR' } }
  return {
    platform: 'whatsapp',
    name: 'notifmakan',
    command: ['notifmakan', 'jadwalmakan', 'notiftidur', 'jadwaltidur', 'setultah', 'ultahku', 'autosholat'],
    multi: true,
    hidden: ['jadwalmakan', 'jadwaltidur', 'ultahku'],
    category: 'group',
    desc: 'Pengingat & ulang tahun',
    descs: {
      notifmakan: 'Pengingat makan (.notifmakan on 07.00,12.00 [menu])',
      notiftidur: 'Pengingat tidur (.notiftidur on 22.00)',
      setultah: 'Simpan ulang tahunmu (.setultah 17-08 atau hapus)',
      autosholat: 'Atur notif sholat global (owner)'
    },
    init,

    async run({ sock, m, command, args, text, reply, isOwner, prefix, mess }) {
      // ── autosholat (owner) ──
      if (command === 'autosholat') {
        if (!isOwner) return reply(mess.owner)
        const cfg = notif.load().sholat
        const sub = String(args[0] || '').toLowerCase()
        if (sub === 'on' || sub === 'off') { cfg.on = sub === 'on'; notif.save(); return reply(`✅ Notif sholat global ${cfg.on ? 'aktif' : 'nonaktif'}.`) }
        if (sub === 'audio') { cfg.audio = String(args[1]).toLowerCase() !== 'off'; notif.save(); return reply(`✅ Audio adzan ${cfg.audio ? 'aktif' : 'nonaktif'}.`) }
        if (sub === 'tutup') {
          const v = String(args[1] || '').toLowerCase()
          if (v === 'off') cfg.close = false
          else if (v === 'on') { cfg.close = true; const mnt = parseInt(args[2], 10); if (mnt >= 1 && mnt <= 60) cfg.minutes = mnt }
          else return reply(`Pakai ${prefix}autosholat tutup on 5 (menit, 1–60) atau off`)
          notif.save()
          return reply(cfg.close ? `✅ Grup ditutup ${cfg.minutes} menit saat 5 waktu sholat (hanya grup yang bot-nya admin).` : '✅ Grup tidak lagi ditutup saat sholat.')
        }
        if (sub === 'kota') {
          const q = args.slice(1).join(' ').trim()
          if (!q) return reply(`Tulis nama kota.\nContoh: ${prefix}autosholat kota bandung`)
          let found
          try { found = await notif.searchCity(q) } catch (e) { return reply(`❌ Gagal mencari kota: ${e.message}`) }
          if (!found.length) return reply('❌ Kota tidak ditemukan.')
          cfg.city = { id: String(found[0].id), nama: found[0].lokasi }
          notif.save()
          return reply(`✅ Kota diset ke *${cfg.city.nama}*.${found.length > 1 ? `\nHasil lain: ${found.slice(1, 5).map((x) => x.lokasi).join(', ')}` : ''}`)
        }
        if (sub === 'cek') {
          const s = await notif.todaySchedule(true)
          if (!s) return reply('❌ Gagal mengambil jadwal dari API (coba lagi nanti).')
          return reply(`*JADWAL SHOLAT* — ${cfg.city.nama}\n${s.date} (zona ${s.tz})\n\n${Object.entries(s.times).map(([k, v]) => `${k.padEnd(8)} ${v}`).join('\n')}`)
        }
        return reply(`*AUTO SHOLAT (global)*\nStatus: ${onoff(cfg.on)}\nKota: ${cfg.city.nama}\nAudio adzan: ${onoff(cfg.audio)}\nTutup grup saat sholat: ${cfg.close ? `🟢 ${cfg.minutes} menit` : '⚪ nonaktif'}\n\n${prefix}autosholat on/off\n${prefix}autosholat kota <nama>\n${prefix}autosholat audio on/off\n${prefix}autosholat tutup on 5 / off\n${prefix}autosholat cek\n\nTiap grup bisa mematikan lewat ${prefix}notifsholat off.`)
      }

      // ── setultah ──
      if (command === 'setultah' || command === 'ultahku') {
        const raw = args.join(' ').trim().toLowerCase()
        if (['hapus', 'reset'].includes(raw)) return reply(notif.delBirthday(m.sender) ? 'Tanggal ulang tahunmu dihapus.' : 'Kamu belum menyimpan tanggal ulang tahun.')
        const mt = raw.match(/^(\d{1,2})[-/. ](\d{1,2})(?:[-/. ](\d{4}))?$/)
        const d = mt && Number(mt[1]), mo = mt && Number(mt[2]), y = mt && mt[3] ? Number(mt[3]) : undefined
        const probe = mt && new Date(Date.UTC(2000, mo - 1, d))
        if (!mt || probe.getUTCMonth() !== mo - 1 || probe.getUTCDate() !== d || (y && (y < 1930 || y > new Date().getFullYear()))) return reply(`Format: ${prefix}setultah <tgl-bln[-tahun]>\nContoh: ${prefix}setultah 17-08 atau ${prefix}setultah 17-08-2002\nHapus: ${prefix}setultah hapus`)
        notif.setBirthday(m.sender, d, mo, y)
        return reply(`🎂 Tersimpan: ${d}/${mo}${y ? `/${y}` : ''}. Teman grup bisa melihatnya lewat ${prefix}ultah.`)
      }

      // ── notifmakan / notiftidur ──
      const k = kinds[command === 'jadwalmakan' ? 'notifmakan' : command === 'jadwaltidur' ? 'notiftidur' : command]
      const sub = String(args[0] || '').toLowerCase()
      const cur = notif.getReminder(k.kind, m.chat, m.sender)
      const list = (r) => r.times.map((x) => `${x} WIB${k.kind === 'makan' ? ` (${notif.mealLabel(x)})` : ''}`).join(', ')
      if (!['on', 'off', 'edit'].includes(sub)) {
        return reply(`*PENGINGAT ${k.name}*\nStatus: ${cur ? onoff(cur.on) : '○ belum diatur'}${cur ? `\nJadwal: ${list(cur)}${cur.menu ? `\nMenu: ${cur.menu}` : ''}` : ''}\n\n${prefix}${command} on ${k.kind === 'makan' ? '07.00,12.00,19.00 [menu]' : '22.00'}\n${prefix}${command} edit <jam,jam>\n${prefix}${command} off\n\nJam boleh pakai titik atau titik dua, pisahkan dengan koma. Pengingat dikirim ke chat ini setiap hari dan men-tag kamu.`)
      }
      if (sub === 'off') {
        if (!cur) return reply(`❌ Belum ada pengingat ${k.kind} di chat ini.`)
        notif.setReminder(k.kind, m.chat, m.sender, { on: false })
        return reply(`✅ Pengingat ${k.kind} dimatikan.`)
      }
      if (sub === 'on' && cur && args.length === 1) {
        notif.setReminder(k.kind, m.chat, m.sender, { on: true })
        return reply(`✅ Pengingat ${k.kind} aktif lagi: ${list(cur)}`)
      }
      if (sub === 'edit' && !cur) return reply(`❌ Belum ada pengingat ${k.kind}. Buat dulu: ${prefix}${command} on 22.00`)
      const times = notif.parseTimes(args[1])
      if (!times.length) return reply(`❌ Format jam salah. Contoh: ${prefix}${command} ${sub} ${k.kind === 'makan' ? '07.00,12.30,19.00' : '22.00'}`)
      if (times.length > 8) return reply('❌ Maksimal 8 jam per pengingat.')
      const menu = k.kind === 'makan' ? (args.slice(2).join(' ').trim() || (sub === 'edit' ? cur.menu : '')) : ''
      const r = notif.setReminder(k.kind, m.chat, m.sender, { times, menu, on: true, last: '' })
      return reply(`✅ Pengingat ${k.kind} ${sub === 'edit' ? 'diperbarui' : 'aktif'}.\nJadwal: ${list(r)}${r.menu ? `\nMenu: ${r.menu}` : ''}`)
    }
  }
}

export default [groupPlugin, reminderPlugin()]
