// .menutema — ganti tema warna kartu menu HTML (tanpa restart, tersimpan di database/config.json)
//   .menutema                      daftar tema + tema aktif
//   .menutema <nama>               pilih tema (reze, neon, crimson, sakura, emerald, sunset, mono, auto)
//   .menutema custom #ff0066 #00ccff   warna sendiri (2 hex: utama + pendamping)
//   .menutema kupu 0-6             jumlah kupu-kupu terbang (0 = mati)
//   .menutema perhalaman 3-15      fitur per halaman di tiap kategori
//   .menutema engine neon|lama     kartu baru / kartu lama
//   .menutema reset                balik ke tema default
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import config from '../../lib/config.js'
import _m149 from '../../lib/neonmenu.js'
const { THEMES, DEFAULT_THEME, HEX } = _m149

const EXTRA = { auto: 'Auto — warna mengikuti thumbnail menu', custom: 'Custom — .menutema custom #hex1 #hex2' }
const norm = (h) => { const x = String(h || '').trim().toLowerCase(); return HEX.test(x) ? x : /^[0-9a-f]{6}$/.test(x) ? '#' + x : null }

export default {
  platform: 'whatsapp',
  name: 'menutema',
  alias: ['temamenu', 'menutheme', 'settemamenu'],
  category: 'owner',
  owner: true,
  desc: 'Ganti tema warna menu HTML (.menutema <nama>)',

  async run({ args, reply, prefix }) {
    if (!['false', '0', 'off'].includes(String(require('../../lib/config').get('lockMenu')).toLowerCase())) return reply('Tampilan menu dikunci, tidak bisa diganti.')
    const arg = (args[0] || '').toLowerCase()
    const now = String(config.get('menuTheme') || DEFAULT_THEME).toLowerCase()

    if (!arg) {
      const rows = [
        ...Object.entries(THEMES).map(([k, v]) => `${k === now ? '✅' : '▫️'} *${k}* — ${v.label}`),
        ...Object.entries(EXTRA).map(([k, v]) => `${k === now ? '✅' : '▫️'} *${k}* — ${v}`)
      ].join('\n')
      return reply(`🎨 *TEMA MENU HTML*\nAktif: *${now}*\n\n${rows}\n\n` +
        `Pilih: ${prefix}menutema <nama>\nWarna sendiri: ${prefix}menutema custom #ff0066 #00ccff\n` +
        `Kupu-kupu: ${prefix}menutema kupu 0-6 • Per halaman: ${prefix}menutema perhalaman 3-15\n` +
        `Kartu lama: ${prefix}menutema engine lama • Reset: ${prefix}menutema reset\n\nLalu ketik ${prefix}menu untuk melihat hasilnya.`)
    }

    if (arg === 'reset') {
      ;['menuTheme', 'menuCustom', 'menuButterflies', 'menuPerPage', 'menuCard'].forEach((k) => config.unset(k))
      return reply(`✅ Tema menu dikembalikan ke default (*${DEFAULT_THEME}*). Ketik ${prefix}menu.`)
    }

    if (arg === 'custom') {
      const a = norm(args[1]), b = norm(args[2] || args[1])
      if (!a || !b) return reply(`Format: ${prefix}menutema custom #ff0066 #00ccff\n(2 warna hex; kalau cuma satu, dipakai untuk keduanya)`)
      config.set('menuCustom', { a, b }); config.set('menuTheme', 'custom')
      return reply(`✅ Tema custom dipasang: ${a} + ${b}. Ketik ${prefix}menu.`)
    }

    if (arg === 'kupu') {
      const n = Number(args[1])
      if (!Number.isInteger(n) || n < 0 || n > 6) return reply(`Isi angka 0-6. Contoh: ${prefix}menutema kupu 3`)
      config.set('menuButterflies', n)
      return reply(`✅ Kupu-kupu: ${n}${n === 0 ? ' (mati)' : ''}.`)
    }

    if (arg === 'perhalaman') {
      const n = Number(args[1])
      if (!Number.isInteger(n) || n < 3 || n > 15) return reply(`Isi angka 3-15. Contoh: ${prefix}menutema perhalaman 6`)
      config.set('menuPerPage', n)
      return reply(`✅ ${n} fitur per halaman.`)
    }

    if (arg === 'engine') {
      const v = (args[1] || '').toLowerCase()
      if (!['neon', 'baru', 'lama', 'classic'].includes(v)) return reply(`Pilih: ${prefix}menutema engine neon  atau  ${prefix}menutema engine lama`)
      config.set('menuCard', v === 'neon' || v === 'baru' ? 'neon' : 'classic')
      return reply(`✅ Kartu menu: *${v === 'neon' || v === 'baru' ? 'neon (baru)' : 'lama'}*.`)
    }

    if (!THEMES[arg] && !EXTRA[arg]) return reply(`Tema *${arg}* tidak ada. Ketik ${prefix}menutema untuk melihat daftar.`)
    config.set('menuTheme', arg)
    await reply(`✅ Tema menu: *${arg}*. Ketik ${prefix}menu untuk melihatnya.`)
  }
}
