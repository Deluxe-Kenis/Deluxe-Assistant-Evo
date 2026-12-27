// cr: rzplus md saca — helper game rich (guitar, ludo, monopoli, poker, ular tangga), disesuaikan untuk reze-md
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname

import fs from 'fs'
import path from 'path'
import axios from 'axios'

const DIR = path.join(__dirname, 'richgames')
const mem = new Map() // nama -> { html, at }
const TTL = 15 * 60 * 1000

// HTML game diambil dari URL, disimpan di memori 15 menit dan di disk (lib/hm/richgames/cache) sebagai cadangan kalau server sumber mati.
async function loadRemote(name, url) {
  const hit = mem.get(name)
  if (hit && Date.now() - hit.at < TTL) return hit.html
  const file = path.join(DIR, 'cache', `${name}.html`)
  try {
    const r = await axios.get(url, { timeout: 20000, responseType: 'text', transformResponse: (x) => x, headers: { 'User-Agent': 'Mozilla/5.0' } })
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

// kirim lewat engine kartu reze-md (lib/rich-rvo); relayMessage sudah dibungkus lib/hm/richfix (tanpa tombol Unduh)
async function sendCard(sock, from, html, label) {
  return require('../rich-rvo/richui.cjs').sendHtml(sock, from, html, label)
}

const _exports = { loadRemote, loadLocal, sendCard }

export default _exports
export { _exports as 'module.exports' }
