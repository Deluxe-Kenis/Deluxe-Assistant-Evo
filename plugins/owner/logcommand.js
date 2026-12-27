// .logcommand on|off|interval <menit>|simpanfile on|off|abaikanowner on|off|reset
// Catat command yang dipakai orang lain; ringkasan dikirim ke owner tiap N menit + disimpan di database/logs/command.log.
// Hook dipanggil dari handler.js (plugin.hook).
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import config from '../../lib/config.js'
import _m148 from '../../lib/util.js'
const { digits } = _m148

const KEY = 'logcommand'
const DEF = { on: false, intervalMenit: 10, simpanFile: true, abaikanOwner: true, abaikanCommand: ['menu', 'ping'] }
const WIB = 7 * 36e5
const LOG_FILE = path.join(__dirname, '..', '..', 'database', 'logs', 'command.log')

const buf = []
let last = Date.now()
let timer = null
let waSock = null
const subjects = new Map()

const cfg = () => ({ ...DEF, ...(config.get(KEY) || {}) })
const setCfg = (patch) => config.set(KEY, { ...(config.get(KEY) || {}), ...patch })
const bool = (v) => ({ on: true, ya: true, true: true, 1: true, off: false, tidak: false, false: false, 0: false })[String(v ?? '').toLowerCase()]
const yn = (b) => (b ? 'ya' : 'tidak')
const owners = () => [...new Set([].concat(config.get('owner') || []).map(digits).filter(Boolean))].map((n) => `${n}@s.whatsapp.net`)

function writeLogFile(line) {
  try {
    fs.mkdirSync(path.dirname(LOG_FILE), { recursive: true })
    try { if (fs.statSync(LOG_FILE).size > 1024 * 1024) fs.renameSync(LOG_FILE, LOG_FILE + '.old') } catch {}
    fs.appendFileSync(LOG_FILE, line + '\n')
  } catch {}
}

async function flush(sock) {
  sock = sock || waSock
  if (!sock || !buf.length) return
  const items = buf.splice(0, buf.length)
  last = Date.now()
  const lines = items.slice(0, 25).map((e) => `• ${new Date(e.t + WIB).toISOString().slice(11, 16)} ${e.who} [${e.where}]\n   ${e.cmd}`)
  const text = `📋 *LOG PERINTAH* (${items.length})\n\n${lines.join('\n')}${items.length > 25 ? `\n\n…dan ${items.length - 25} lainnya (lihat database/logs/command.log)` : ''}`
  for (const to of owners()) await sock.sendMessage(to, { text }).catch(() => null)
}

async function groupName(sock, jid) {
  if (subjects.has(jid)) return subjects.get(jid)
  const name = (await sock.groupMetadata(jid).catch(() => null))?.subject || jid
  subjects.set(jid, name)
  return name
}

async function hook(sock, m, { command, text, isOwner }) {
  try {
    const c = cfg()
    if (!c.on) return
    if (c.abaikanOwner && isOwner) return
    if ((c.abaikanCommand || []).map((v) => String(v).toLowerCase()).includes(command)) return
    waSock = sock
    const where = m.isGroup ? `grup ${await groupName(sock, m.chat)}` : 'pribadi'
    const prefixUsed = [].concat(config.get('prefix') || ['.']).find((p) => m.text?.startsWith(p)) || '.'
    const entry = { t: Date.now(), who: `${m.pushName || '-'} (${digits(m.sender)})`, where, cmd: `${prefixUsed}${command}${text ? ' ' + String(text).slice(0, 80) : ''}` }
    if (c.simpanFile) writeLogFile(`${new Date(entry.t).toISOString()} | ${entry.who} | ${entry.where} | ${entry.cmd}`)
    buf.push(entry)
    if (!(Number(c.intervalMenit) > 0)) await flush(sock)
    else if (buf.length > 200) buf.shift()
  } catch (e) { console.error('[logcommand]', e.message) }
}

export default {
  platform: 'whatsapp',
  name: 'logcommand',
  alias: ['logcmd'],
  category: 'owner',
  owner: true,
  desc: 'Catat & laporkan command yang dipakai user ke owner',
  hook,

  init(sock) {
    waSock = sock
    if (timer) clearInterval(timer)
    timer = setInterval(async () => {
      try { const c = cfg(); if (c.on && Number(c.intervalMenit) > 0 && Date.now() - last >= c.intervalMenit * 60000) await flush() } catch (e) { console.error('[logcommand tick]', e.message) }
    }, 30_000)
    timer.unref?.()
  },

  async run({ text, prefix: p, reply }) {
    const args = String(text || '').trim().split(/\s+/).filter(Boolean)
    const sub = (args[0] || '').toLowerCase()
    const view = (note = '') => {
      const c = cfg()
      return reply(
        `${note ? note + '\n\n' : ''}*▢ LOG COMMAND*\nStatus        : ${c.on ? '✅ aktif' : '❌ mati'}\n` +
        `Interval      : ${Number(c.intervalMenit) > 0 ? `tiap ${c.intervalMenit} menit` : 'tiap command'}\nSimpan file   : ${yn(c.simpanFile)}\nAbaikan owner : ${yn(c.abaikanOwner)}\n\n` +
        `Penggunaan:\n${p}logcommand on\n${p}logcommand off\n${p}logcommand interval <menit>\n${p}logcommand simpanfile on|off\n${p}logcommand abaikanowner on|off\n${p}logcommand reset\n\n` +
        `Interval 0 = kirim tiap ada command. Log juga tersimpan di database/logs/command.log.`
      )
    }

    if (!sub || sub === 'status') return view()
    if (sub === 'on' || sub === 'off') { setCfg({ on: sub === 'on' }); return view(`Log command ${sub === 'on' ? 'dihidupkan ✅' : 'dimatikan ❌'}`) }
    if (sub === 'interval') {
      const n = Number(args[1])
      if (args[1] === undefined || !Number.isInteger(n) || n < 0 || n > 1440) return reply(`Contoh:\n${p}logcommand interval 10\n${p}logcommand interval 0\nIsi 0 sampai 1440 (menit).`)
      setCfg({ intervalMenit: n })
      return view(`Interval: ${n > 0 ? `tiap ${n} menit` : 'tiap command'} ✅`)
    }
    if (sub === 'simpanfile' || sub === 'abaikanowner') {
      const b = bool(args[1])
      if (b === undefined) return reply(`Contoh:\n${p}logcommand ${sub} on\n${p}logcommand ${sub} off`)
      setCfg(sub === 'simpanfile' ? { simpanFile: b } : { abaikanOwner: b })
      return view(`${sub === 'simpanfile' ? 'Simpan file' : 'Abaikan owner'}: ${yn(b)} ✅`)
    }
    if (sub === 'reset') { config.unset(KEY); return view('Pengaturan log command dikembalikan ke awal ↩️') }
    return view()
  }
}
