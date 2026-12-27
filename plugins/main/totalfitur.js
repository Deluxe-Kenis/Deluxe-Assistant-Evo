/*
 * Plugin : totalfitur — resumen total de comandos y desglose por categoría
 * Uso    : #totalfitur            -> tarjeta HTML (motor lib/rich-rvo/richui.cjs)
 *          #totalfitur text       -> fuerza la versión de texto normal
 * Nota   : el snippet totalfitur.js que circula (plugin ESM estilo "run/cmd") usa
 *          lib/ui/MessageBuilder.js (AIRich), que NO existe en reze-md. Aquí se construye
 *          de nuevo con las fuentes de datos de reze-md (lib/loader.js + lib/hm/categories.js)
 *          y se envía mediante el motor de tarjetas que ya funciona en este proyecto (richui.sendHtml),
 *          igual que el que usan #menu / las funciones rich de juegos.
 */
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import loader from '../../lib/loader.js'
import cats from '../../lib/hm/categories.js'

const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// Categoría -> lista de entradas de comando (tienen .cmd, .alias[], .desc, .owner, .group, .hidden).
// Igual que la lógica collect() de lib/richmenu.js para que las cifras coincidan con #menu.
function collect(isOwner) {
  const map = new Map()
  for (const e of loader.getEntries()) {
    if (e.hidden || (e.platform && ![].concat(e.platform).includes('whatsapp'))) continue
    if (e.owner && !isOwner) continue
    if (!map.has(e.category)) map.set(e.category, [])
    map.get(e.category).push(e)
  }
  return map
}

function summarize(isOwner) {
  const map = collect(isOwner)
  const categoriesData = [...map.entries()]
    .map(([cat, list]) => ({
      cat,
      label: cats.labelOf(cat),
      // "commands" = una línea de menú (comando principal); "withAlias" = contado con sus alias.
      commands: list.length,
      withAlias: list.reduce((n, e) => n + 1 + (e.alias ? e.alias.length : 0), 0)
    }))
    .sort((a, b) => b.commands - a.commands || a.label.localeCompare(b.label))

  const totalKategori = categoriesData.length
  const totalCommand = categoriesData.reduce((n, c) => n + c.commands, 0)
  const totalWithAlias = categoriesData.reduce((n, c) => n + c.withAlias, 0)
  return { categoriesData, totalKategori, totalCommand, totalWithAlias }
}

function buildHtml({ categoriesData, totalKategori, totalCommand, totalWithAlias }) {
  const max = Math.max(1, ...categoriesData.map((c) => c.commands))
  const cards = categoriesData.map((c, i) => `
    <div class="cat-card" style="--tilt:${i % 2 === 0 ? '-0.7deg' : '0.7deg'};--bar:${Math.max(12, Math.round(c.commands / max * 100))}%;--tag:${i % 3 === 0 ? '#ffe066' : i % 3 === 1 ? '#ffd8a8' : '#d8f5a2'};">
      <div class="cat-top">
        <span class="cat-name">${esc(c.label)}</span>
        <span class="cat-pill">${c.commands} funciones</span>
      </div>
      <div class="ink-track"><div class="ink-fill"></div></div>
    </div>`).join('')

  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no" />
<title>Total de Funciones del Bot</title>
<style>
:root{--paper:#fbf6ee;--card:#fffdf9;--ink:#1e1b18;--muted:#5c554e;--yellow:#ffd43b;--mint:#b2f2bb;--sky:#a5d8ff;}
*{box-sizing:border-box;user-select:none;-webkit-tap-highlight-color:transparent}
html,body{margin:0;padding:0;background:#ece5d8;color:var(--ink);font-family:"Comic Sans MS","Chalkboard SE","Bradley Hand",system-ui,-apple-system,sans-serif}
.sheet{max-width:440px;margin:12px auto;background:var(--paper);border:2.5px solid var(--ink);border-radius:18px 22px 16px 24px / 22px 16px 24px 18px;box-shadow:5px 6px 0 var(--ink);padding:16px;position:relative;overflow:hidden}
.sheet::before{content:"";position:absolute;inset:0;background-image:radial-gradient(rgba(30,27,24,0.06) 1px, transparent 0);background-size:14px 14px;pointer-events:none}
.top-bar{display:flex;align-items:center;gap:8px;margin-bottom:12px}
.brand{display:inline-flex;align-items:center;gap:8px;background:var(--yellow);border:2px solid var(--ink);border-radius:12px 16px 13px 15px / 15px 12px 16px 13px;padding:5px 12px;font-weight:800;font-size:15px;transform:rotate(-1.2deg);box-shadow:2px 3px 0 var(--ink)}
.hero-box{background:var(--card);border:2.2px solid var(--ink);border-radius:15px 19px 14px 18px / 18px 14px 19px 15px;padding:14px;margin-bottom:14px;box-shadow:3px 4px 0 var(--ink)}
.hero-title{margin:0 0 4px;font-size:20px;font-weight:900;letter-spacing:-0.3px}
.hero-sub{margin:0 0 12px;font-size:12px;color:var(--muted)}
.stats-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.stat-box{border:2px solid var(--ink);border-radius:12px 15px 12px 14px / 14px 12px 15px 12px;padding:8px 9px;box-shadow:2.5px 3px 0 var(--ink)}
.stat-box.a{background:var(--sky);transform:rotate(-0.8deg)}
.stat-box.b{background:var(--mint);transform:rotate(0.8deg)}
.stat-box.c{background:var(--yellow);transform:rotate(-0.4deg)}
.stat-label{font-size:10px;font-weight:700;opacity:0.85}
.stat-val{font-size:19px;font-weight:900;line-height:1.15;margin-top:2px}
.sec-head{display:flex;align-items:center;justify-content:space-between;margin:4px 2px 10px;font-size:13px;font-weight:900}
.cat-list{display:flex;flex-direction:column;gap:9px}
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
  <div class="top-bar"><div class="brand">📋 TOTAL DE FUNCIONES</div></div>
  <div class="hero-box">
    <h1 class="hero-title">Resumen de Comandos y Categorías</h1>
    <p class="hero-sub">Detalle de las funciones activas instaladas en el bot ahora mismo.</p>
    <div class="stats-grid">
      <div class="stat-box a"><div class="stat-label">Categorías</div><div class="stat-val">${totalKategori}</div></div>
      <div class="stat-box b"><div class="stat-label">Comandos</div><div class="stat-val">${totalCommand}</div></div>
      <div class="stat-box c"><div class="stat-label">+ Alias</div><div class="stat-val">${totalWithAlias}</div></div>
    </div>
  </div>
  <div class="sec-head"><span>Por categoría</span><span>${categoriesData.length} categorías</span></div>
  <div class="cat-list">
    ${cards || '<div class="cat-card"><div class="cat-top"><span class="cat-name">Aún no hay categorías</span><span class="cat-pill">0 funciones</span></div></div>'}
  </div>
</div>
</body>
</html>`
}

function buildPlain({ categoriesData, totalKategori, totalCommand, totalWithAlias }) {
  let out = `*Total de Funciones del Bot*\n\n`
  out += `Categorías: ${totalKategori}\n`
  out += `Comandos: ${totalCommand}\n`
  out += `Comandos + alias: ${totalWithAlias}\n\n`
  for (const c of categoriesData) out += `• ${c.label} — ${c.commands} funciones\n`
  return out.trim()
}

export default {
  platform: 'whatsapp',
  name: 'totalfitur',
  alias: ['fitur', 'totalcmd'],
  category: 'main',
  desc: 'Resumen total de comandos y desglose por categoría (#totalfitur | #totalfitur text)',

  async run(ctx) {
    const { sock, m, args, isOwner, reply } = ctx
    const data = summarize(isOwner)
    const forceText = ['text', 'biasa'].includes(String(args[0] || '').toLowerCase())

    if (!forceText) {
      try {
        const html = buildHtml(data)
        await require('../../lib/rich-rvo/richui.cjs').sendHtml(sock, m.chat, html, 'Total de Funciones')
        return
      } catch (e) {
        console.error('[totalfitur] tarjeta falló, usando texto:', e.message)
      }
    }
    return reply(buildPlain(data))
  }
}
