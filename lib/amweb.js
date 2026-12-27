// Render AM lewat runtime web (port dari .namrender Diezy v16, creator: @rnzdzy_)
// Tidak butuh libEGL sistem: Chromium memakai SwiftShader bawaannya.
import path from 'node:path'
import { createRequire } from 'node:module'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const require = createRequire(import.meta.url)
const RUNTIME_URL = 'https://am.zervida.my.id/runtime/preset.html'
const MAX_RENDER_MS = 10 * 60 * 1000
const MAX_OUTPUT_BYTES = 90 * 1024 * 1024
let busy = false

async function launch() {
  let chromium
  try { ({ chromium } = await import('playwright')) } catch {
    throw new Error('Playwright belum terpasang. Jalankan: npm install')
  }
  const opts = {
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--enable-webgl',
      '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required']
  }
  try {
    return await chromium.launch(opts)
  } catch (e) {
    if (!/Executable doesn't exist/i.test(e.message)) throw e
    const cli = path.join(path.dirname(require.resolve('playwright/package.json')), 'cli.js')
    await promisify(execFile)(process.execPath, [cli, 'install', 'chromium'], { timeout: 5 * 60 * 1000, maxBuffer: 16 * 1024 * 1024 })
    return chromium.launch(opts)
  }
}

export function validShareUrl(raw) {
  try {
    const u = new URL(raw)
    return u.protocol === 'https:' && /^(www\.)?alightcreative\.com$/.test(u.hostname) && u.pathname.startsWith('/am/share/')
  } catch { return false }
}

function toBuffer(r) {
  if (r instanceof Uint8Array) return Buffer.from(r)
  const s = typeof r === 'string' && r.startsWith('data:') ? r : r?.base64 || r?.dataUrl || r?.blob
  return typeof s === 'string' ? Buffer.from(s.split(',').pop(), 'base64') : null
}

export async function renderWeb(url, { resolution = 720, fps = 30, quality = 'high' } = {}) {
  if (!validShareUrl(url)) throw new Error('Butuh link https://alightcreative.com/am/share/...')
  if (busy) throw new Error('Masih ada render web lain yang berjalan. Coba lagi sebentar.')
  busy = true
  let browser, timer
  try {
    browser = await launch()
    const page = await browser.newPage({ viewport: { width: 1365, height: 900 } })
    page.setDefaultTimeout(45000)
    const job = (async () => {
      await page.goto(RUNTIME_URL, { waitUntil: 'domcontentloaded', timeout: 60000 })
      await page.waitForTimeout(2500)
      const ready = await page.evaluate(() => typeof window.AM?.loadPreset === 'function' && typeof window.AM?.renderVideo === 'function')
      if (!ready) throw new Error('Runtime web tidak menyediakan AM.loadPreset/renderVideo.')
      await page.evaluate(async () => { await window.AM.stopDefaultLoad?.() })
      await page.evaluate(u => window.AM.loadPreset(u), url)
      return page.evaluate(o => window.AM.renderVideo(o), { resolution, fps, quality })
    })()
    job.catch(() => {})
    const result = await Promise.race([job, new Promise((_, rej) => {
      timer = setTimeout(() => rej(new Error('Render melewati batas 10 menit.')), MAX_RENDER_MS)
    })])
    const out = toBuffer(result)
    if (!out?.length) throw new Error('Renderer tidak mengembalikan MP4.')
    if (out.length > MAX_OUTPUT_BYTES) throw new Error('Video melebihi 90 MB.')
    return out
  } finally {
    clearTimeout(timer)
    await browser?.close().catch(() => {})
    busy = false
  }
}
