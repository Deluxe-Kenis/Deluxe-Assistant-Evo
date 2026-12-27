// cr: haimiya md saca
// info/totalfitur — rekap total plugin, total command & jumlah command per kategori, tampil sebagai kartu RICH HTML.
//
// Nama Plugins: totalfitur — Creator: JoooTzyh — no hapus sumber
// Channel: https://whatsapp.com/channel/0029VbCMK1N35fLocOdiz00T
// Diport ke Haimiya MD: angka dihitung dari registry plugin bot yang sebenarnya (ctx.plugins),
// kartu dikirim lewat lib/richsend.js. Kalau kartu rich gagal, otomatis kirim teks biasa.

const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const ucword = (s) => String(s || '').replace(/(^|[\s_-])([a-z])/g, (_, a, b) => a + b.toUpperCase())

// hitung dari registry plugin yang sebenarnya
function collect(plugins) {
  const list = [...new Set(plugins || [])].filter((p) => p && p.command)
  const cmds = new Set()
  const perCat = new Map()
  for (const p of list) {
    const cat = String(p.category || 'lainnya').toLowerCase()
    if (!perCat.has(cat)) perCat.set(cat, new Set())
    for (const c of [].concat(p.command).map((x) => String(x).toLowerCase())) {
      cmds.add(c)
      perCat.get(cat).add(c)
    }
  }
  const categories = [...perCat.entries()]
    .map(([k, set]) => ({ label: ucword(k), count: set.size }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
  return { totalPlugins: list.length, totalCommands: cmds.size, categories }
}

function buildCard({ categories, totalPlugins, totalCommands }) {
  const max = Math.max(1, ...categories.map((c) => c.count))
  const rows = categories.map((c, i) => `
			<div class="cat-card" style="--tilt:${i % 2 === 0 ? '-0.7deg' : '0.7deg'};--bar:${Math.max(12, Math.round((c.count / max) * 100))}%;--tag:${i % 3 === 0 ? '#ffe066' : i % 3 === 1 ? '#ffd8a8' : '#d8f5a2'};">
				<div class="cat-top">
					<span class="cat-name">${esc(c.label)}</span>
					<span class="cat-pill">${c.count} fitur</span>
				</div>
				<div class="ink-track">
					<div class="ink-fill"></div>
				</div>
			</div>`).join('')

  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no" />
<title>Total Fitur Bot</title>
<style>
:root{--paper:#fbf6ee;--card:#fffdf9;--ink:#1e1b18;--muted:#5c554e;--yellow:#ffd43b;--mint:#b2f2bb;--sky:#a5d8ff}
*{box-sizing:border-box;user-select:none;-webkit-tap-highlight-color:transparent}
html,body{margin:0;padding:0;background:#ece5d8;color:var(--ink);font-family:"Comic Sans MS","Chalkboard SE","Bradley Hand",system-ui,-apple-system,sans-serif}
.sheet{max-width:440px;margin:12px auto;background:var(--paper);border:2.5px solid var(--ink);border-radius:18px 22px 16px 24px / 22px 16px 24px 18px;box-shadow:5px 6px 0 var(--ink);padding:16px;position:relative;overflow:hidden}
.sheet::before{content:"";position:absolute;inset:0;background-image:radial-gradient(rgba(30,27,24,0.06) 1px, transparent 0);background-size:14px 14px;pointer-events:none}
.top-bar{display:flex;align-items:center;justify-content:flex-start;gap:8px;margin-bottom:12px;position:relative}
.brand{display:inline-flex;align-items:center;gap:8px;background:var(--yellow);border:2px solid var(--ink);border-radius:12px 16px 13px 15px / 15px 12px 16px 13px;padding:5px 12px;font-weight:800;font-size:15px;transform:rotate(-1.2deg);box-shadow:2px 3px 0 var(--ink)}
.hero-box{background:var(--card);border:2.2px solid var(--ink);border-radius:15px 19px 14px 18px / 18px 14px 19px 15px;padding:14px;margin-bottom:14px;box-shadow:3px 4px 0 var(--ink);position:relative}
.hero-title{margin:0 0 4px;font-size:20px;font-weight:900;letter-spacing:-0.3px}
.hero-sub{margin:0 0 12px;font-size:12px;color:var(--muted)}
.stats-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.stat-box{border:2px solid var(--ink);border-radius:12px 15px 12px 14px / 14px 12px 15px 12px;padding:10px 12px;box-shadow:2.5px 3px 0 var(--ink)}
.stat-box.plugins{background:var(--sky);transform:rotate(-0.8deg)}
.stat-box.cmds{background:var(--mint);transform:rotate(0.8deg)}
.stat-label{font-size:11px;font-weight:700;opacity:0.85}
.stat-val{font-size:22px;font-weight:900;line-height:1.15;margin-top:2px}
.stat-unit{font-size:11px;font-weight:700}
.sec-head{display:flex;align-items:center;justify-content:space-between;margin:4px 2px 10px;font-size:13px;font-weight:900}
.cat-list{display:flex;flex-direction:column;gap:9px;position:relative}
.cat-card{background:var(--card);border:2px solid var(--ink);border-radius:12px 15px 13px 14px / 14px 12px 15px 13px;padding:9px 12px;transform:rotate(var(--tilt, 0deg));box-shadow:2.5px 3px 0 var(--ink)}
.cat-top{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px}
.cat-name{font-size:13px;font-weight:800}
.cat-pill{background:var(--tag, var(--yellow));border:1.8px solid var(--ink);border-radius:999px;padding:1px 9px;font-size:11px;font-weight:800}
.ink-track{height:9px;border:1.8px solid var(--ink);border-radius:999px;background:#f1ece1;overflow:hidden}
.ink-fill{height:100%;width:var(--bar, 40%);background:var(--ink);border-radius:999px}
</style>
</head>
<body>
<div class="sheet">
	<div class="top-bar">
		<div class="brand">
			<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1e1b18" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
				<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>
			</svg>
			<span>TOTAL FITUR</span>
		</div>
	</div>

	<div class="hero-box">
		<h1 class="hero-title">Rekap Perintah &amp; Kategori</h1>
		<p class="hero-sub">Rincian fitur aktif yang terpasang di bot saat ini.</p>
		<div class="stats-grid">
			<div class="stat-box plugins">
				<div class="stat-label">Total Plugins</div>
				<div class="stat-val">${totalPlugins}</div>
				<div class="stat-unit">file</div>
			</div>
			<div class="stat-box cmds">
				<div class="stat-label">Total Fitur</div>
				<div class="stat-val">${totalCommands}</div>
				<div class="stat-unit">perintah</div>
			</div>
		</div>
	</div>

	<div class="sec-head">
		<span>Per Kategori</span>
		<span>${categories.length} kategori</span>
	</div>

	<div class="cat-list">
		${rows || '<div class="cat-card"><div class="cat-top"><span class="cat-name">Belum ada kategori</span><span class="cat-pill">0 fitur</span></div></div>'}
	</div>
</div>
</body>
</html>`
}

function plainText({ categories, totalPlugins, totalCommands }) {
  const top = categories.slice(0, 12).map((c) => `▬ ${c.label}: ${c.count}`).join('\n')
  return `🧮 *TOTAL FITUR*\n\n▬ *Total plugin:* ${totalPlugins}\n▬ *Total command:* ${totalCommands}\n▬ *Kategori:* ${categories.length}\n\n${top}`
}

module.exports = {
  name: 'totalfitur',
  command: ['totalfitur', 'totalcmd', 'totalcommand', 'totalfeature'],
  category: 'info',
  emoji: '🧮',
  desc: 'Total plugin, command & kategori bot (kartu rich)',
  usage: '',
  run: async ({ sock, msg, from, plugins, reply, react }) => {
    const data = collect(plugins)
    try {
      if (react) react('🕒')
      const richsend = require('../../haimiya/lib/richsend.js')
      await richsend.sendHtml(sock, from, buildCard(data), { label: 'Total Fitur', quoted: msg })
      if (react) react('✅')
    } catch (err) {
      console.error('[TOTALFITUR RICH]', err && err.message)
      await reply(plainText(data))
    }
  },
  _collect: collect,
  _buildCard: buildCard
}
