// cr: haimiya md saca — helper game rich yang dipindahkan dari Haimiya AI MD (monopolirich, pokerrich, guitar)
'use strict'
const fs = require('fs')
const path = require('path')
const axios = require('axios')

const DIR = path.join(__dirname, 'richgames')
const mem = new Map() // nama -> { html, at }
const TTL = 15 * 60 * 1000

// HTML game diambil dari URL (seperti di Haimiya), disimpan di memori 15 menit dan di disk sebagai cadangan kalau server sumber mati.
async function loadRemote(name, url) {
  const hit = mem.get(name)
  if (hit && Date.now() - hit.at < TTL) return hit.html
  const file = path.join(DIR, 'cache', `${name}.html`)
  try {
    const r = await axios.get(url, { timeout: 20000, responseType: 'text', transformResponse: (x) => x, headers: { 'User-Agent': 'Haimiya-richgames/1.0' } })
    const html = String(r.data || '')
    if (html.length < 500 || !/<(html|style|script|div)/i.test(html)) throw new Error('isi bukan HTML kartu')
    mem.set(name, { html, at: Date.now() })
    try { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, html) } catch {}
    return html
  } catch (e) {
    if (fs.existsSync(file)) {
      console.log(`[RICHGAMES] ${name}: server sumber gagal (${e.message}), pakai salinan disk`)
      const html = fs.readFileSync(file, 'utf8')
      mem.set(name, { html, at: Date.now() - TTL + 60 * 1000 })
      return html
    }
    throw new Error(`gagal ambil kartu (${e.message})`)
  }
}

const loadLocal = (name) => fs.readFileSync(path.join(DIR, `${name}.html`), 'utf8')

async function sendCard(sock, from, html, label) {
  const richui = (() => { try { return require('./richui') } catch { return null } })()
  if (!richui || !richui.sendHtml) throw new Error('rich HTML tidak tersedia di bot ini')
  return richui.sendHtml(sock, from, html, label)
}

module.exports = { loadRemote, loadLocal, sendCard }
