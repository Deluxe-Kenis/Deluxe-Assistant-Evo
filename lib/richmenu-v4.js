// Menu RICH V4 — port kartu menu rich reze (lib/rich-van/richui.js -> menuApp).
// Satu kartu HTML interaktif: navigasi kategori, pencarian, halaman, jam & uptime berjalan.
// Dipakai plugins/main/menu.js lewat lib/richmenu.js saat menuCard = 'v4'.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import fs from 'fs'
import path from 'path'
import config from './config.js'
import util from './util.js'

const rup = (n) => '$' + Math.floor(Number(n) || 0).toLocaleString('es-AR')
const mask = (n) => String(n).replace(/\d(?=\d{4})/g, '*')

async function avatarOf(ctx) {
  try {
    const url = await ctx.sock.profilePictureUrl(ctx.m.sender, 'image')
    const r = await fetch(url)
    if (!r.ok) return null
    return Buffer.from(await r.arrayBuffer())
  } catch { return null }
}

// Kategori yang bisa dilihat user ini -> bentuk data kartu reze
function collectCats(ctx) {
  const menu = require('./menu')
  const { catIcon, cmdIcon } = require('./rich-van/menuicons')
  const cats = []
  for (const [id, list] of menu.groups('whatsapp')) {
    const items = list.filter((e) => !(e.owner && !ctx.isOwner))
    if (!items.length) continue
    cats.push({
      id, icon: catIcon(id), label: id.charAt(0).toUpperCase() + id.slice(1), desc: `${items.length} funciones de ${id}`,
      items: items.map((e) => ({ i: cmdIcon({ command: [e.cmd], name: e.cmd, desc: e.desc }, id), c: e.cmd, d: e.desc || '' }))
    })
  }
  const hot = new Set(cats.filter((c) => c.items.length >= 10).sort((a, b) => b.items.length - a.items.length).slice(0, 2).map((c) => c.id))
  return cats.map((c) => ({ ...c, hot: hot.has(c.id) }))
}

async function send(ctx, which) {
  const richui = require('./rich-van/richui')
  const { sendHtmlCard } = require('./htmlcard')
  const { m, sock, prefix, isOwner, isPremium } = ctx
  const cats = collectCats(ctx)
  if (!cats.length) return false

  const key = String(which || '').trim().toLowerCase()
  const hit = cats.find((c) => c.id.toLowerCase() === key)
  const start = key === 'all' ? 'all' : hit ? 'cat' : 'home'

  const num = String((m.sender || '').split('@')[0])
  let limit = 'ilimitado'
  if (!isOwner && !isPremium) {
    try { const st = require('./limit').status([m.sender, ...(m.altIds || [])], false); limit = `${st.left}/${st.max}` } catch { limit = '-' }
  }
  let avatar = ''
  try { avatar = await richui.avatarUri(await avatarOf(ctx)) } catch {}

  const total = cats.reduce((a, c) => a + c.items.length, 0)
  let users = 0
  try { users = require('./users').list().length } catch {}

  const base = {
    banner: '', prefix, start, cat: hit ? hit.id : '', link: '',
    user: {
      greeting: util.greeting(config.get('timezone')),
      name: m.pushName || mask(num),
      status: isOwner ? '♕ Owner' : isPremium ? '♕ Premium' : 'Miembro',
      chat: m.isGroup ? 'Grupo' : 'Privado',
      avatar, level: null, limit
    },
    info: { mode: config.get('mode') === 'self' ? 'Privado' : 'Público', users, total, uptime: Math.floor(process.uptime()) }
  }

  // Batas ukuran payload: ringkas bertahap sampai muat (kategori yang dibuka tetap lengkap)
  const budget = (Number(config.get('richMenuMaxKB')) || 150) * 1024
  const CAP = [0, 0, 0, 0, 40, 16, 6]
  const shape = (c, tier) => {
    const open = hit && c.id === hit.id
    const t = open ? Math.min(tier, 1) : tier
    const cut = t === 0 ? 0 : t === 1 ? (open ? 60 : 34) : -1
    const items = c.items.map((it) => ({ i: t >= 3 ? '' : it.i, c: it.c, d: cut === 0 ? it.d : cut < 0 ? '' : String(it.d || '').slice(0, cut) }))
    const cap = open ? 0 : CAP[t]
    return cap && items.length > cap ? { ...c, items: items.slice(0, cap), n: items.length } : { ...c, items }
  }
  let card
  for (let tier = 0; tier < CAP.length; tier++) {
    card = richui.menuApp({ ...base, cats: cats.map((c) => shape(c, tier)) })
    if (card.html.length <= budget) break
  }
  return sendHtmlCard(sock, m, card.html, card.label, '📖', { quoted: m })
}

const _exports = { send }

export default _exports
export { _exports as 'module.exports' }
