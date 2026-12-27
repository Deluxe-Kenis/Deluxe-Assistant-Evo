/*
 * Plugin : cmd — detail perintah & pencarian fitur (gaya reze).
 *   .cmd <perintah>      detail: kategori, fungsi, alias, cara pakai, syarat
 *   .carifitur <kata>    cari perintah dari nama / alias / deskripsi / kategori
 * Sumber data: loader.getEntries() (semua plugin + case.js), jadi selalu ikut hot reload.
 */
import loader from '../../lib/loader.js'

const names = (e) => [e.cmd, ...(e.alias || [])].map((x) => String(x).toLowerCase())

function score(e, words) {
  const n = names(e), desc = String(e.desc || '').toLowerCase(), cat = String(e.category || '').toLowerCase()
  let total = 0
  for (const w of words) {
    let s = 0
    if (n.includes(w)) s = 100
    else if (n.some((x) => x.startsWith(w))) s = 60
    else if (n.some((x) => x.includes(w))) s = 40
    if (desc.includes(w)) s += 20
    if (cat === w) s += 10
    else if (!s && cat.includes(w)) s += 5
    if (!s) return 0 // semua kata harus cocok
    total += s
  }
  return total
}

export default {
  name: 'cmd',
  alias: ['cekcmd', 'carifitur', 'caricmd', 'cari'],
  category: 'info',
  desc: 'Lihat detail perintah atau cari fitur',

  async run({ command, args, prefix, isOwner, platform, reply }) {
    const searching = command === 'carifitur' || command === 'caricmd' || command === 'cari'
    const pfx = String(prefix || '.').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const q = args.join(' ').toLowerCase().replace(new RegExp(`^${pfx}`), '').trim()

    const visible = loader.getEntries().filter((e) => !e.hidden && (isOwner || !e.owner) && (!e.platform || [].concat(e.platform).includes(platform || 'whatsapp')))

    if (!q) {
      return reply(
        `*CARI PERINTAH* 🔎\n\n` +
        `${prefix}cmd <perintah> → detail & cara pakai\n` +
        `${prefix}carifitur <kata> → cari perintah\n\n` +
        `Contoh:\n${prefix}cmd play\n${prefix}carifitur sticker\n\n` +
        `Total ${visible.length} perintah. Lihat semua: ${prefix}allmenu`
      )
    }

    const search = () =>
      visible
        .map((e) => [e, score(e, q.split(/\s+/))])
        .filter(([, s]) => s > 0)
        .sort((a, b) => b[1] - a[1] || a[0].cmd.localeCompare(b[0].cmd))
        .map(([e]) => e)

    if (searching) {
      const found = search()
      if (!found.length) return reply(`Tidak ada perintah yang cocok dengan "${q}". Coba kata lain, atau lihat ${prefix}allmenu.`)
      const shown = found.slice(0, 15)
      return reply(
        `*HASIL PENCARIAN* 🔎\n"${q}" • ${found.length} cocok\n\n` +
        shown.map((e) => `• ${prefix}${e.cmd}${e.desc ? ` — ${e.desc}` : ` _(${e.category})_`}`).join('\n') +
        `\n\nⓘ Detail: ${prefix}cmd <perintah>` +
        (found.length > shown.length ? `\n(${found.length - shown.length} lainnya tidak ditampilkan, persempit kata kuncinya)` : '')
      )
    }

    // detail satu perintah (nama utama atau alias)
    const word = q.split(/\s+/)[0]
    const e = visible.find((x) => names(x).includes(word))
    if (!e) {
      const sim = search().slice(0, 5)
      return reply(
        `Perintah "${word}" tidak ditemukan.` +
        (sim.length ? `\n\nMungkin maksud kamu:\n${sim.map((x) => `• ${prefix}${x.cmd}`).join('\n')}` : `\n\nCoba ${prefix}carifitur <kata>.`)
      )
    }
    const p = loader.findPlugin(e.cmd) || {}
    const alias = (e.alias || []).filter((a) => a !== e.cmd)
    const syarat = [e.owner && 'Khusus owner', p.premium && 'Khusus premium', e.group && 'Hanya di grup', p.admin && 'Harus admin grup', p.private && 'Hanya private chat', p.limit && 'Memakai limit'].filter(Boolean)
    return reply(
      `*${prefix}${e.cmd.toUpperCase()}*\n\n` +
      [
        `Kategori : ${e.category}`,
        e.desc && `Fungsi   : ${e.desc}`,
        alias.length && `Alias    : ${alias.map((a) => prefix + a).join(', ')}`,
        `Pakai    : ${prefix}${e.cmd}${p.usage ? ' ' + p.usage : ''}`,
        syarat.length && `Syarat   : ${syarat.join(' • ')}`
      ].filter(Boolean).join('\n') +
      `\n\nⓘ Perintah sejenis: ${prefix}menu ${e.category}`
    )
  }
}
