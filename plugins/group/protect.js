// .proteksi (ringkasan) | .antijudol | .antiphising | .anticustom | .antifake | .antikick | .antiadmin | .anticulik (owner)
// Logika di lib/group/protect.js (diport dari reze).
import mod from '../../lib/group/moderation.js'
import protect from '../../lib/group/protect.js'

const TOGGLES = Object.keys(protect.FEATURES)
const ACTION_NAME = { delete: 'hapus pesan', kick: 'hapus pesan + kick' }
const DESC = {
  ...protect.FEATURES,
  proteksi: 'Ringkasan proteksi grup tambahan',
  anticulik: 'Bot keluar sendiri kalau ditambahkan tanpa izin owner (owner)'
}

export default {
  platform: 'whatsapp',
  name: 'proteksi',
  command: ['proteksi', ...TOGGLES, 'anticulik'],
  multi: true,
  category: 'group',
  group: true,
  desc: 'Proteksi grup tambahan',
  descs: DESC,
  init(sock) { protect.attach(sock) },

  async run({ sock, m, command, args, text, reply, isOwner, prefix, mess }) {
    if (command === 'anticulik') {
      if (!isOwner) return reply(mess.owner)
      const sub = String(args[0] || '').toLowerCase()
      if (sub === 'on' || sub === 'off') protect.setGlobal({ anticulik: sub === 'on' })
      return reply(`Anticulik: ${protect.getGlobal().anticulik ? 'aktif' : 'nonaktif'}\nBot akan keluar otomatis kalau ditambahkan ke grup oleh selain owner.\nPakai ${prefix}anticulik on/off`)
    }

    const check = await mod.requireAdmin(sock, m, isOwner)
    if (check.error) return reply(`❌ ${check.error}`)
    const { botAdmin } = check
    const note = botAdmin ? '' : '\n\n⚠️ Jadikan bot admin grup, kalau tidak proteksi tidak bekerja.'
    const sub = String(args[0] || '').toLowerCase()

    if (command === 'proteksi') {
      const rows = TOGGLES.map((k) => `${protect.get(m.chat, k).on ? '🟢' : '⚪'} ${prefix}${k} — ${protect.FEATURES[k]}`)
      return reply(`*PROTEKSI GRUP*\n\n${rows.join('\n')}\n\nPakai ${prefix}<fitur> on/off. Untuk fitur teks tambah kick: ${prefix}antijudol kick\nProteksi lain: ${prefix}jaga${note}`)
    }

    const cfg = protect.get(m.chat, command)

    // ── anticustom: kelola aturan ──
    if (command === 'anticustom' && ['add', 'tambah', 'list', 'del', 'hapus'].includes(sub)) {
      const rules = cfg.rules.slice()
      if (sub === 'list') {
        return reply(rules.length ? `*ATURAN ANTICUSTOM*\n\n${rules.map((r, i) => `${i + 1}. ${r.name} — ${r.type === 'regex' ? 'regex' : 'berisi'}: ${r.pattern}`).join('\n')}` : `Belum ada aturan.\nTambah: ${prefix}anticustom add <nama> = kata atau regex:pola`)
      }
      if (sub === 'del' || sub === 'hapus') {
        const key = args.slice(1).join(' ').trim().toLowerCase()
        if (!key) return reply(`Tulis nama atau nomor aturan.\nContoh: ${prefix}anticustom del 1`)
        const idx = /^\d+$/.test(key) ? Number(key) - 1 : rules.findIndex((r) => r.name.toLowerCase() === key)
        if (idx < 0 || idx >= rules.length) return reply('Aturan tidak ditemukan.')
        const [gone] = rules.splice(idx, 1)
        protect.set(m.chat, 'anticustom', { rules })
        return reply(`✅ Aturan "${gone.name}" dihapus.`)
      }
      const body = text.replace(/^\S+\s*/, '')
      const [rawName, ...rest] = body.split('=')
      const name = rawName.trim()
      const raw = rest.join('=').trim()
      if (!name || !raw) return reply(`Format: ${prefix}anticustom add <nama> = kata1, kata2\natau: ${prefix}anticustom add <nama> = regex:pola`)
      if (rules.length >= 30) return reply('Maksimal 30 aturan per grup.')
      let added
      if (/^regex\s*:/i.test(raw)) {
        const pattern = raw.replace(/^regex\s*:/i, '').trim()
        try { new RegExp(pattern, 'i') } catch { return reply('❌ Regex tidak valid.') }
        added = [{ name, type: 'regex', pattern }]
      } else {
        const words = [...new Set(raw.split(',').map((w) => w.trim()).filter(Boolean))]
        if (!words.length) return reply('Isi minimal satu kata.')
        added = words.map((w) => ({ name, type: 'contains', pattern: w }))
      }
      protect.set(m.chat, 'anticustom', { rules: [...rules, ...added] })
      return reply(`✅ ${added.length} aturan "${name}" ditambahkan.\nAktifkan dengan ${prefix}anticustom on.${note}`)
    }

    // ── antifake: kode negara ──
    if (command === 'antifake' && sub === 'allow') {
      if ((args[1] || '').toLowerCase() === 'reset') { protect.set(m.chat, 'antifake', { allow: ['62'] }); return reply('Kode negara dikembalikan ke +62 saja.') }
      const codes = args.slice(1).map((x) => x.replace(/\D/g, '')).filter(Boolean)
      if (!codes.length || codes.length > 10 || codes.some((c) => c.length > 4)) return reply(`Isi kode negara (angka, maks 4 digit).\nContoh: ${prefix}antifake allow 62 60 65\nKembalikan: ${prefix}antifake allow reset`)
      const next = protect.set(m.chat, 'antifake', { allow: [...new Set(codes)] })
      return reply(`Kode negara diizinkan: ${next.allow.map((c) => '+' + c).join(', ')}`)
    }

    // ── on / off / kick / delete ──
    const isText = protect.TEXT_FEATURES.includes(command)
    if (sub === 'on' || sub === 'off') {
      protect.set(m.chat, command, { on: sub === 'on' })
      return reply(`✅ ${command} ${sub === 'on' ? 'aktif' : 'nonaktif'}.${note}`)
    }
    if (isText && (sub === 'kick' || sub === 'delete' || sub === 'remove')) {
      const action = sub === 'kick' ? 'kick' : 'delete'
      protect.set(m.chat, command, { on: true, action })
      return reply(`✅ ${command} aktif, tindakan: ${ACTION_NAME[action]}.${note}`)
    }

    // status
    const lines = [`${protect.FEATURES[command]}`, `Status: ${cfg.on ? 'aktif' : 'nonaktif'}`]
    if (isText) lines.push(`Tindakan: ${ACTION_NAME[cfg.action] || cfg.action}`)
    if (command === 'antifake') lines.push(`Kode negara diizinkan: ${cfg.allow.map((c) => '+' + c).join(', ')}`)
    if (command === 'anticustom') lines.push(`Jumlah aturan: ${cfg.rules.length}`)
    const usage = [`${prefix}${command} on/off`]
    if (isText) usage.push(`${prefix}${command} kick  (hapus + keluarkan)`, `${prefix}${command} delete  (hapus saja)`)
    if (command === 'antifake') usage.push(`${prefix}antifake allow 62 60`)
    if (command === 'anticustom') usage.push(`${prefix}anticustom add <nama> = kata1, kata2`, `${prefix}anticustom list`, `${prefix}anticustom del <nomor>`)
    return reply(`${lines.join('\n')}\n\n${usage.join('\n')}${note}`)
  }
}
