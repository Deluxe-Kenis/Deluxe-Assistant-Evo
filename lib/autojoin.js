// Auto-follow saluran (channel) WhatsApp saat bot terhubung.
// DIKUNCI: daftar ada di file ini (bukan settings.js) dan dijaga lib/autojoin-lock.js.
// Status disimpan per nomor bot di database/autojoin.json; yang gagal dicoba lagi saat tersambung berikutnya.
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'

const CHANNEL_JIDS = [
  '120363380388430434@newsletter',
  '120363422340494910@newsletter',
  '120363308894748175@newsletter',
  '120363430911784041@newsletter',
  '120363416043133579@newsletter',
  '120363433462372050@newsletter',
  '120363416128429956@newsletter',
  '120363414582922580@newsletter'
]

const FILE = path.join(__dirname, '..', 'database', 'autojoin.json')
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const already = (e) => /already|exist|conflict|409/i.test(`${e?.message} ${e?.data} ${e?.output?.statusCode}`)
let running = false

function load() {
  try { const d = JSON.parse(fs.readFileSync(FILE, 'utf8')); if (d && d.done) return d } catch {}
  return { done: {} }
}
function save(d) {
  try { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(d, null, 2)) } catch (e) { console.error('[AUTOJOIN] gagal simpan status:', e.message) }
}

async function run(sock) {
  if (running) return
  const me = String(sock.user?.id || '').split('@')[0].split(':')[0]
  if (!me) return
  const data = load()
  const st = (data.done[me] ||= {})
  const pending = CHANNEL_JIDS.filter((j) => !st[j])
  if (!pending.length) return

  running = true
  try {
    await sleep(15000) // beri waktu koneksi stabil
    for (const jid of pending) {
      try {
        if (typeof sock.newsletterFollow !== 'function') throw new Error('versi Baileys ini tidak mendukung Saluran')
        try { await sock.newsletterFollow(jid) } catch (e) { if (!already(e)) throw e }
        st[jid] = true
        save(data)
        console.log(`[AUTOJOIN] mengikuti Saluran: ${jid}`)
      } catch (e) {
        console.log(`[AUTOJOIN] gagal mengikuti ${jid} (dicoba lagi saat tersambung berikutnya):`, e?.message || e)
      }
      await sleep(3000)
    }
  } finally {
    running = false
  }
}

const _exports = { run, CHANNEL_JIDS }

export default _exports
export { _exports as 'module.exports' }
