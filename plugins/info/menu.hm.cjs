// cr: haimiya md saca
// main/menu — satu file: metadata + kode fitur (gabungan dari engine5/plugins/main/menu.js)
const __hm = require("../../haimiya/lib/adapter/e5.js")
const __meta = {
  "name": "menu",
  "command": [
    "menu",
    "help"
  ],
  "category": "info",
  "desc": "Tampilkan daftar perintah",
  "usage": ".menu [kategori|all]"
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/main").split('\\').join('/')
module.exports = __hm.plugin("main/menu", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/menu.js'
  const __hmDef = (m) => (m && m.__esModule ? m.default : m);
  const __hmUrl = require('url').pathToFileURL(__filename).href;
  const __hmExports = {};
  const fs = __hmDef(require("fs"));
  const path = __hmDef(require("path"));
  const { fileURLToPath } = require("url");
  
  const handler = async (m, { sock, getMenuData, usedPrefix, isOwner, isPremium, text, botSet, getMenuConfig, isJadiBot, db, richMenu }) => {
  
  	// varian menu Kureza (.setmenu 4-15 => kz1..kz12, atau pratinjau `.menu kz5`): tampilan Kureza, kategori dari plugin Haimiya
  	{
  		const _dt = (text || '').trim().toLowerCase()
  		const _ui = require('../../haimiya/lib/uimode.js')
  		const _forced = /^kz([1-9]|1[0-2])$/.test(_dt) ? _dt : ''
  		const _variant = _forced || (_ui.isKureza() ? _ui.getMenu() : '')
  		if (_variant) {
  			try {
  				const kz = require('../../haimiya/lib/kurezamenu.js')
  				const hmz = require('../../haimiya/lib/haimiyamenu.js')
  				const raw = getMenuData() || {}
  				const cats = {}
  				for (const [cat, cmds] of Object.entries(raw)) {
  					const names = (cmds || []).map((c) => {
  						if (typeof c === 'string') return c
  						if (Array.isArray(c)) return c[0]
  						const cmd = c.cmd ?? c.command
  						return Array.isArray(cmd) ? cmd[0] : typeof cmd === 'string' ? cmd : ''
  					}).filter(Boolean)
  					if (names.length) cats[cat] = names
  				}
  				const _sub = _forced ? '' : _dt
  				const _known = _sub === '' || _sub === 'all' || _sub in cats
  				if (_known) {
  					let teks = ''
  					if (_sub === 'all') teks = Object.entries(cats).map(([c, n]) => hmz.section(c, n, usedPrefix)).join('\n\n')
  					else if (_sub) teks = hmz.section(_sub, cats[_sub], usedPrefix)
  					if (_sub && global.menuPromo) teks = `${teks}\n\n${global.menuPromo}`
  					const l = (isOwner || isPremium) ? null : db.getLimitInfo(m.sender)
  					const ok = await kz.send({
  						variant: _variant, sock, m, categories: cats, teks, prefix: usedPrefix, isOwner, isPremium,
  						limitText: l ? `${l.limit}/${l.max}` : 'unlimited',
  						botVersion: require('../../haimiya/package.json').version,
  						mode: botSet.public ? 'public' : 'self'
  					})
  					if (ok) return
  				}
  			} catch (err) {
  				console.log('[MENU] varian Kureza gagal, pakai menu teks:', err.message)
  			}
  		}
  	}
  	// tampilan modern (bergaya referensi): `.menu` = banner + INFO BOT/KAMU + tombol; `.menu list` = daftar Pilih Menu
  	{
  		const _t = (text || '').trim().toLowerCase()
  		const _style = require('../../haimiya/lib/uimode.js').getMenu()
  		if (_t === 'list' || (_t === '' && _style === 'modern')) {
  			try {
  				const modern = require('../../haimiya/lib/modernmenu.js')
  				const raw = getMenuData() || {}
  				const categories = {}
  				let totalCmds = 0
  				for (const [cat, cmds] of Object.entries(raw)) {
  					const n = (cmds || []).length
  					if (n) { categories[cat] = cmds; totalCmds += n }
  				}
  				if (_t === 'list') {
  					if (await modern.sendMenuList(sock, m, { categories, totalCmds })) return
  				} else {
  					const jam = parseInt(new Date().toLocaleString('en-US', { timeZone: 'Asia/Jakarta', hour: 'numeric', hour12: false }), 10)
  					const greet = jam < 11 ? 'pagi' : jam < 15 ? 'siang' : jam < 18 ? 'sore' : 'malam'
  					const l = (isOwner || isPremium) ? null : db.getLimitInfo(m.sender)
  					const ok = await modern.sendMainMenu(sock, m, {
  						isOwner, isPremium, greet, totalCmds,
  						name: m.pushName || 'kak',
  						limitText: l ? `${l.limit}/${l.max}` : 'unlimited',
  						botVersion: require('../../haimiya/package.json').version
  					})
  					if (ok) return
  				}
  			} catch (err) {
  				console.log('[MENU] menu modern gagal, pakai menu teks:', err.message)
  			}
  		}
  	}
  	// mode rich (.uimode rich): kartu menu interaktif Haimiya MD; mode text atau gagal -> lanjut ke menu teks di bawah
  	// `.menu html` / `.menu rich` = paksa kartu menu HTML (walau .uimode text); `.menu text` / `.menu biasa` = menu teks polos
  	const _rt = (text || '').trim().toLowerCase()
  	const forceHtml = ['html', 'rich'].includes(_rt)
  	if (forceHtml && typeof richMenu === 'function' && await richMenu('', true)) return
  	if (!forceHtml && _rt === '' && require('../../haimiya/lib/uimode.js').getMenu() === 'rich' && typeof richMenu === 'function' && await richMenu('', true)) return
  	if (!forceHtml && typeof richMenu === 'function' && await richMenu(_rt)) return
  
  	const rawMenu = getMenuData()
  	const forceText = ['text', 'biasa'].includes((text || '').trim().toLowerCase()) // `.menu text` = menu teks polos
	const sub = forceText ? '' : (text || '').trim().toLowerCase()
  
  	const menu = {}
  	for (const [cat, cmds] of Object.entries(rawMenu || {})) {
  		menu[cat] = (cmds || []).map(c => {
  			if (typeof c === 'string') return c
  			if (Array.isArray(c)) return c[0]
  			const cmd = c.cmd ?? c.command
  			if (Array.isArray(cmd)) return cmd[0]
  			if (typeof cmd === 'string') return cmd
  			return c
  		})
  	}
  
  	const status = isOwner ? 'owner' : isPremium ? 'premium' : 'free user'
  	const typeSub = `${font(`this is the result for the *menu ${sub}*`)}`
  	const prfx = botSet.multiprefix ? `[${botSet.prefix || '.'}]` : 'multi prefix'
  	const info = m.senderInfo
  	const myinfo = info?.username ? `@${info.username}` : info?.jid?.split('@')[0] || info?.lid?.split('@')[0] || m.sender.split('@')[0]
  	const limitInfo = (isOwner || isPremium) ? 'unlimited' : (() => { const l = db.getLimitInfo(m.sender); return `${l.limit}/${l.max}` })()
  	
  	const greeting = m.pushName || 'kak'
  	
  	const formatSection = (category, cmds) => {
  		if (!cmds?.length) return ''
  		const label = (c) => {
  			const rawCmd = c.cmd ?? (Array.isArray(c.command) ? c.command[0] : c.command) ?? c
  			const name = typeof rawCmd === 'string' ? rawCmd : (rawCmd?.cmd ?? '')
  			return `${usedPrefix}${name}`
  		}
  		const lines = cmds.map((c) => `▢ ${label(c)}`)
  		return `${font(`*⌯ menu ${category}*\n${lines.join('\n')}`)}`
  	}
  
  	const botInfo = `${font(`*⌯ bot info:*`)}
  - bot name : *${global.namaBot}*
  - creator : *${global.namaOwner}*
  - prefix : \`${prfx}\`
  - mode : *${botSet.public ? 'public' : 'self'}*
  - library : *${global.library}*
  - version : \`${global.versi}\`
  - runtime : *${global.rtBot}*
  - type : *${global.typeSc}*
  - database : *${global.data}*`
  
  	const userInfo = `${font(`*⌯ users info:*`)}
  - name : *${m.pushName}*
  - number/username : *${myinfo}*
  - status : *${status}*
  - limit : \`${limitInfo}\``
  
  	const CATEGORY_ALIAS = {
  		random: 'main',
  	}
  
  	const allFolders = Object.keys(menu).sort()
	const hm = require("../../haimiya/lib/haimiyamenu.js")
	const totalCmd = Object.values(menu).reduce((n, c) => n + (c?.length || 0), 0)
	const head = hm.header({
		ucapan: hm.ucapan(), name: m.pushName || greeting, botname: global.botname || global.namaBot,
		versi: global.versi, mode: botSet.public ? 'Public' : 'Self', total: totalCmd,
		owner: global.namaOwner, status: isOwner ? 'Owner' : isPremium ? 'Premium' : 'User', limit: limitInfo
	})
	let teks = ''

	if (sub === 'all') {
		teks = head + '\n\n' + Object.entries(menu).map(([cat, cmds]) => hm.section(cat, cmds, usedPrefix)).filter(Boolean).join('\n\n')

	} else if (sub) {
		const folder = CATEGORY_ALIAS[sub] || sub
		teks = head + '\n\n'
		if (menu[folder]?.length) {
			teks += hm.section(folder, menu[folder], usedPrefix)
		} else if (folder in menu) {
			teks += `Belum ada command di kategori *${folder}*`
		} else {
			teks += `*Kategori ${sub}* tidak ditemukan.\n\n` + hm.categories(allFolders, usedPrefix)
		}

	} else {
		// menu utama: header + daftar kategori supaya perintahnya kelihatan
		teks = head + '\n\n' + hm.categories(allFolders, usedPrefix) + '\n\n' + `Ketik *${usedPrefix}menu all* untuk semua perintah, atau *${usedPrefix}menu <kategori>* untuk satu kategori.`
	}

	if (sub) teks += '\n\n' + hm.footer()

	if (global.menuPromo) teks = `${String(teks).replace(/\s+$/, '')}\n\n${global.menuPromo}`
  
  	// Menu rich/modern sudah ditangani di atas (modernmenu / richMenu). Di sini cukup kirim menu teks.
  	// (Dulu lewat entry.build() dari setmenu.js lama -> selalu error "entry.build is not a function".)
  	return sock.sendMessage(m.chat, { text: teks }, { quoted: m })
  }
  
  handler.command = ['menu']
  const __hmDefault = handler
  Object.defineProperty(__hmExports, "default", { enumerable: true, get: () => __hmDefault });
  return __hmExports
})
