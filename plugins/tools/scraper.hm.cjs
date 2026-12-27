// cr: haimiya md saca
// .scraper — Auto Scraper AI: buat scraper otomatis untuk sebuah website (API kyzo / rizkyrohan.ai.id).
// Port dari plugin ESM "scraper" (kode asli: rohan, ESM: JoooTzyh). Owner saja.
// Kunci & host: global.kyzoapi = { url, key } di settings.js (kalau kosong dipakai bawaan di bawah).
'use strict'
const axios = require('axios')

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const isHttp = (v) => { try { return ['http:', 'https:'].includes(new URL(v).protocol) } catch { return false } }
const fmtSec = (s) => { const t = Math.max(0, Math.round(s)); return t >= 60 ? `${Math.floor(t / 60)}m ${t % 60}s` : `${t}s` }

function parseInput(raw) {
  const parts = raw.split('|').map((s) => s.trim()).filter(Boolean)
  let url = '', rest = []
  const i = parts.findIndex(isHttp)
  if (i !== -1) { url = parts[i]; rest = parts.filter((_, k) => k !== i) }
  else {
    const m = raw.match(/https?:\/\/[^\s|]+/i)
    if (m) { url = m[0]; rest = raw.replace(m[0], '').split('|').map((s) => s.trim()).filter(Boolean) }
  }
  let instruction = rest[0] || '', sampleInput = rest[1] || ''
  if (instruction && !sampleInput && isHttp(instruction)) { sampleInput = instruction; instruction = '' }
  return { url, instruction, sampleInput }
}

const api = () => {
  const c = global.kyzoapi || {}
  return { url: String(c.url || 'https://rizkyrohan.ai.id').replace(/\/+$/, ''), key: c.key || 'kyzo_8c654bff7c735cff' }
}

module.exports = {
  name: 'scraper',
  command: ['scraper', 'autoscraper', 'scrape'],
  category: 'tools',
  desc: 'Auto Scraper AI: buat scraper website otomatis',
  usage: '<url> | <instruksi> | <contoh input>',
  owner: true,
  run: async ({ sock, msg, from, text, prefix, command, react, reply }) => {
    const p = prefix || '.'
    const help = `Masukkan URL website.\n\nContoh:\n${p}${command} https://example.com\n${p}${command} https://chatai.com | ambil chat ai nya | hai\n${p}${command} https://anime.com | ambil search, detail, dan link stream | one piece\n${p}${command} https://igdl.com | ambil downloader nya | https://www.instagram.com/p/xxxxx`
    const raw = String(text || '').trim()
    if (!raw) return reply(help)
    const { url, instruction, sampleInput } = parseInput(raw)
    if (!url) return reply('URL website tidak ditemukan.\n\n' + help)
    let target
    try { target = new URL(url) } catch { return reply('URL tidak valid.') }
    const h = api()

    // pesan progres tunggal yang di-edit terus
    let progKey = null
    const steps = []
    const show = async (head, body) => {
      steps.push(`• ${head}${body ? ` — ${String(body).split('\n')[0]}` : ''}`)
      const txt = `⏳ *AUTO SCRAPER*\n\n${steps.slice(-8).join('\n')}`
      try {
        if (progKey) await sock.sendMessage(from, { text: txt, edit: progKey })
        else progKey = (await sock.sendMessage(from, { text: txt }, { quoted: msg }))?.key
      } catch {}
    }

    try {
      react?.('⏱️')
      await show('Memulai', `Target: ${target.href}`)
      await show('Membuat job', 'mengirim request ke API')
      const { data: created } = await axios.post(`${h.url}/api/autoscraper-create`,
        { link: url, instruksi: instruction, input: sampleInput },
        { params: { key: h.key }, headers: { 'Content-Type': 'application/json' }, timeout: 30000, validateStatus: () => true })
      if (!created?.status || !created?.job) {
        react?.('❌')
        return reply(`Gagal membuat job:\n${created?.message || 'respons tidak valid'}`)
      }
      const job = created.job
      await show('Job dibuat', `ID: ${job}`)

      const t0 = Date.now()
      let fails = 0, last = null, lastStep = ''
      while (Date.now() - t0 < 20 * 60 * 1000) {
        await sleep(4000)
        let st
        try {
          st = (await axios.get(`${h.url}/api/autoscraper-status`, { params: { key: h.key, job }, timeout: 20000, validateStatus: () => true })).data
          fails = 0
        } catch {
          if (++fails >= 5) { react?.('❌'); return reply(`Gagal mengecek status berulang kali.\nJob: ${job}`) }
          continue
        }
        if (st?.status === 'proses') {
          const label = `${st.step || 'Proses'} (langkah ${st.total_step}, ${fmtSec(st.berjalan_detik)})`
          if (label !== lastStep) { lastStep = label; await show('Proses', label) }
          continue
        }
        last = st
        break
      }
      if (!last) { react?.('❌'); return reply(`Melebihi batas waktu tunggu 20 menit.\nJob mungkin masih berjalan di server (job: ${job}).`) }
      if (last.status !== true) {
        react?.('❌')
        return reply(`✗ Gagal${last.step ? ` (${last.step})` : ''}:\n${last.message || 'tidak diketahui'}`)
      }

      const list = Array.isArray(last.result) ? last.result : []
      await show('Selesai', `${list.length} scraper, mengirim file`)
      const failed = []
      for (const [i, s] of list.entries()) {
        let buf = null
        if (s.url) { try { buf = Buffer.from((await axios.get(s.url, { responseType: 'arraybuffer', timeout: 60000, maxContentLength: 20 * 1024 * 1024 })).data) } catch {} }
        if (!buf && s.code) buf = Buffer.from(s.code, 'utf8')
        if (!buf) { failed.push(s); continue }
        const base = String(s.name === 'cloudflare' ? 'cloudflare' : s.file || `scraper-${s.name}`).replace(/\.(cjs|js|txt)$/i, '')
        const status = s.name === 'cloudflare' ? 'helper' : s.tes_berhasil ? 'berhasil' : 'bermasalah, lihat komentar di bawah kode'
        await sock.sendMessage(from, {
          document: buf, mimetype: 'text/javascript', fileName: `${base}.cjs`,
          caption: `AUTO SCRAPER AI (${i + 1}/${list.length})\n\nWebsite: ${target.hostname}\nScraper: ${s.name}\nTujuan: ${s.tujuan || '-'}\nStatus tes: ${status}${s.url ? `\nLink: ${s.url}` : ''}`
        }, { quoted: msg })
      }
      const ringkas = list.map((s, i) => `${i + 1}. ${s.name} ${s.name === 'cloudflare' ? '•' : s.tes_berhasil ? '✓' : '!'} — ${s.tujuan || '-'}`).join('\n')
      await reply(
        `*Proses berhasil diselesaikan!*\n\nWebsite: ${target.hostname}\n` +
        (instruction ? `Instruksi: ${instruction}\n` : '') +
        `Job: ${job}\nCloudflare: ${last.cloudflare || '-'}\nTurnstile: ${last.turnstile ? 'terdeteksi' : 'tidak terdeteksi'}\n\nScraper:\n${ringkas}\n\n` +
        (last.penjelasan ? `Penjelasan:\n${last.penjelasan}\n\n` : '') +
        (failed.length ? `Gagal mengirim ${failed.length} file (cek link di API).\n` : '') +
        (last.catatan ? `Catatan: ${last.catatan}` : '')
      )
      react?.('✅')
    } catch (e) {
      console.error('[SCRAPER]', e)
      react?.('❌')
      return reply(`Scraper error:\n${e?.message || String(e)}`)
    }
  }
}
