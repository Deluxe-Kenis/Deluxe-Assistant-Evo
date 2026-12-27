// cr: haimiya md saca
// owner/setmenu — ganti tipe tampilan menu: text (balasan teks biasa) atau rich (kartu RICH HTML).
// Catatan: dulu file ini berisi 2 implementasi "setmenu" numpuk jadi satu (versi lama 7-tipe UI
// yang sudah mati/tidak dipakai, ditimpa oleh versi text/rich di bawah lewat lib/uimode.js).
// Versi lama sudah dihapus supaya tidak lagi tabrakan/membingungkan dengan versi aktif ini.
const __hm = require("../../haimiya/lib/adapter/e5.js")
const __meta = {
  "name": "setmenu",
  "command": [
    "setmenu"
  ],
  "category": "owner",
  "desc": "Ganti tipe tampilan menu (termasuk 12 varian Kureza)",
  "usage": ".setmenu 1-15",
  "owner": true
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/main").split('\\').join('/')
module.exports = __hm.plugin("main/setmenu", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/setmenu.js'
  const __hmExports = {};

  // pilihan 1-3 = menu bawaan Haimiya, 4-15 = 12 tampilan menu Kureza (lib/kurezamenu.js). Disimpan lewat lib/uimode.js
  const kureza = require('../../haimiya/lib/kurezamenu.js')
  const MENU_TYPES = {
  	1: { key: 'text', label: 'Text', description: 'Menu teks biasa' },
  	2: { key: 'rich', label: 'Rich HTML', description: 'Kartu menu HTML interaktif (kategori, cari, halaman)' },
  	3: { key: 'modern', label: 'Modern', description: 'Banner + info bot + tombol (bawaan)' }
  }
  for (const v of kureza.VARIANTS) MENU_TYPES[3 + v.n] = { key: v.id, label: `Kureza ${v.title}`, description: v.desc }
  const uimode = require('../../haimiya/lib/uimode.js')
  const ALIAS = { biasa: 'text', teks: 'text', html: 'rich', kartu: 'rich', card: 'rich', default: 'modern' }

  // "kz5" | "kureza5" | "kureza v5" | "v5" => kz5
  const resolveKureza = (arg) => {
  	const mm = /^(?:kz|kureza ?v?|v)(\d{1,2})$/.exec(arg.replace(/\s+/g, ' '))
  	const n = mm ? Number(mm[1]) : 0
  	return n >= 1 && n <= 12 ? `kz${n}` : null
  }

  const handler = async (m, { sock, text, usedPrefix, reply }) => {
  	const arg = (text || '').trim().toLowerCase()
  	const dzKey = resolveKureza(arg)
  	const byName = Object.values(MENU_TYPES).find((v) => v.key === (dzKey || ALIAS[arg] || arg))
  	const choice = byName || MENU_TYPES[arg]

  	if (!arg) {
  		const curKey = uimode.getMenu()
  		const curNum = Object.keys(MENU_TYPES).find((k) => MENU_TYPES[k].key === curKey)
  		const current = MENU_TYPES[curNum]
  		const list = Object.entries(MENU_TYPES).map(([num, v]) => ` ${num}. *${v.label}* — ${v.description}`).join('\n')
  		const textList = `*Set tipe menu*\nMenu saat ini: *${current.label}*\n\n*Pilihan:*\n${list}\n\nPakai: *${usedPrefix}setmenu 1* sampai *15* (atau nama: text, rich, modern, kz1-kz12)\nVariant menuhsn: *${usedPrefix}setmenuhsn v1-v5*`
  		// daftar pilihan sebagai tombol single_select; kalau gagal kirim, jatuh ke teks biasa
  		try {
  			const rows = (from, to) => Object.entries(MENU_TYPES).filter(([n]) => n >= from && n <= to).map(([n, v]) => ({ header: '', title: `${n}. ${v.label}${v.key === curKey ? ' ✓' : ''}`, description: v.description, id: `${usedPrefix}setmenu ${n}` }))
  			await sock.sendButtons(m.chat, {
  				text: `*Set tipe menu*\nMenu saat ini: *${current.label}*\n\nPilih tampilan menu dari daftar di bawah.`,
  				footer: global.botname || 'Haimiya MD',
  				contextInfo: { mentionedJid: [] },
  				buttons: [{ title: '☰ Pilih Tampilan Menu', icon: 'NONE', sections: [{ title: 'Menu Haimiya', rows: rows(1, 3) }, { title: 'Varian Menu Kureza', rows: rows(4, 15) }] }]
  			}, { quoted: m })
  			return
  		} catch (e) {
  			return reply(textList)
  		}
  	}

  	if (!choice) return reply(`Pilihan tidak valid. Ketik *${usedPrefix}setmenu* untuk lihat pilihan.`)

  	uimode.setMenu(choice.key)
  	return reply(`✅ Tipe menu diubah ke *${choice.label}*.\nKetik *${usedPrefix}menu* untuk mencoba. Berlaku langsung tanpa restart.`)
  }

  handler.command = ['setmenu']
  handler.owner = true

  const __hmDefault = handler
  Object.defineProperty(__hmExports, "MENU_TYPES", { enumerable: true, get: () => MENU_TYPES });
  Object.defineProperty(__hmExports, "default", { enumerable: true, get: () => __hmDefault });
  return __hmExports
})
