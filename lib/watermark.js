// cr: Haimiya MD
/*
 * lib/watermark.js — credit & watermark otomatis untuk SEMUA fitur.
 * Membungkus sock.sendMessage sekali, jadi berlaku untuk semua plugin & case.js tanpa mengubahnya satu-satu:
 *   • teks balasan        -> ditambah baris  "_© Haimiya MD_"
 *   • caption gambar/video/dokumen -> ditambah baris yang sama
 *   • gambar (Buffer jpg/png) -> diberi watermark kecil di pojok kanan bawah
 * Tidak disentuh: stiker, audio, reaksi, hapus/edit, polling, kontak, lokasi, pesan tombol/list/rich.
 * Pengaturan (settings.js / .set):  global.credit  global.watermark  global.autoCredit  global.imageWatermark
 *   autoCredit=false  -> matikan credit teks/caption     imageWatermark=false -> matikan watermark gambar
 */
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import fs from 'fs'
import os from 'os'
import path from 'path'
import _m90 from 'child_process'
const { execFile } = _m90

const FONT = path.join(__dirname, '..', 'assets', 'fonts', 'Poppins-Medium.ttf')
const marked = new WeakSet() // buffer yang sudah bermarka (mis. banner welcome) -> jangan ditimpa dua kali
const mark = (buf) => { try { if (buf && typeof buf === 'object') marked.add(buf) } catch {} return buf }

const credit = () => String(global.credit === undefined ? 'Kureza' : global.credit).trim()
const wmText = () => String(global.watermark === undefined ? 'Kureza' : global.watermark).trim()
const creditOn = () => global.autoCredit !== false && !!credit()
const imageOn = () => global.imageWatermark !== false && !!wmText()
const line = () => `_© ${credit()}_`

const SKIP_KEYS = ['delete', 'react', 'edit', 'sticker', 'audio', 'poll', 'contacts', 'location', 'forward', 'buttons', 'templateButtons',
  'sections', 'interactiveButtons', 'listMessage', 'interactiveMessage', 'productMessage', 'groupInvite', 'disappearingMessagesInChat', 'pin']

function withCredit(txt) {
  const t = String(txt || '')
  if (t.includes(line()) || t.includes('© ' + credit())) return t // sudah ada
  return t ? `${t}\n\n${line()}` : line()
}

function ffmpegBin() { try { return require('@ffmpeg-installer/ffmpeg').path } catch { return 'ffmpeg' } }
const esc = (t) => String(t).replace(/\\/g, '\\\\\\\\').replace(/:/g, '\\:').replace(/'/g, '\u2019')

// Tulis watermark ke gambar jpg/png; gagal apa pun -> kembalikan gambar asli.
async function watermarkImage(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 100 || buf.length > 12 * 1024 * 1024 || marked.has(buf)) return buf
  const isPng = buf[0] === 0x89 && buf[1] === 0x50
  const isJpg = buf[0] === 0xff && buf[1] === 0xd8
  if (!isPng && !isJpg) return buf
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wm-'))
  const inp = path.join(dir, 'in' + (isPng ? '.png' : '.jpg'))
  const out = path.join(dir, 'out' + (isPng ? '.png' : '.jpg'))
  try {
    fs.writeFileSync(inp, buf)
    const vf = `drawtext=fontfile='${FONT}':text='${esc('© ' + wmText())}':fontcolor=white@0.85:fontsize=max(14\\,min(w\\,h)/28):x=w-tw-w/40:y=h-th-h/40:box=1:boxcolor=black@0.35:boxborderw=6`
    await new Promise((res, rej) => execFile(ffmpegBin(), ['-y', '-loglevel', 'error', '-i', inp, '-vf', vf, '-frames:v', '1', ...(isJpg ? ['-q:v', '2'] : []), out],
      { timeout: 15000 }, (e) => (e ? rej(e) : res())))
    const r = fs.readFileSync(out)
    return r.length ? mark(r) : buf
  } catch (e) {
    return buf
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

// Video (Buffer mp4) -> tulis watermark; gagal / terlalu besar -> video asli
// hasil di-cache per buffer asal, supaya JPM tidak encode ulang video yang sama untuk tiap grup
const videoCache = new WeakMap()
function watermarkVideo(buf) {
  if (!Buffer.isBuffer(buf)) return Promise.resolve(buf)
  if (!videoCache.has(buf)) videoCache.set(buf, encodeVideo(buf))
  return videoCache.get(buf)
}
async function encodeVideo(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 100 || buf.length > 30 * 1024 * 1024 || marked.has(buf)) return buf
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wmv-'))
  const inp = path.join(dir, 'in.mp4'), out = path.join(dir, 'out.mp4')
  try {
    fs.writeFileSync(inp, buf)
    const vf = `drawtext=fontfile='${FONT}':text='${esc('© ' + wmText())}':fontcolor=white@0.85:fontsize=max(14\\,min(w\\,h)/28):x=w-tw-w/40:y=h-th-h/40:box=1:boxcolor=black@0.35:boxborderw=6,scale=trunc(iw/2)*2:trunc(ih/2)*2`
    await new Promise((res, rej) => execFile(ffmpegBin(), ['-y', '-loglevel', 'error', '-i', inp, '-vf', vf, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '24', '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', out],
      { timeout: 90000 }, (e) => (e ? rej(e) : res())))
    const r = fs.readFileSync(out)
    return r.length ? mark(r) : buf
  } catch (e) {
    return buf
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}

// { url } -> unduh dulu supaya bisa diberi watermark; gagal / kebesaran -> tetap { url }
async function fromUrl(media, max) {
  if (Buffer.isBuffer(media) || !/^https?:/i.test(String(media?.url || ''))) return media
  try {
    const r = await fetch(media.url, { signal: AbortSignal.timeout(30000) })
    if (!r.ok || Number(r.headers.get('content-length') || 0) > max) return media
    const b = Buffer.from(await r.arrayBuffer())
    return b.length <= max ? b : media
  } catch { return media }
}

async function decorate(jid, c) {
  if (!c || typeof c !== 'object') return c
  if (SKIP_KEYS.some((k) => k in c)) return c
  if (String(jid || '').endsWith('@newsletter') && !c.text && !c.image) return c
  const n = { ...c }
  if (typeof n.text === 'string' && !n.image && !n.video && !n.document) {
    if (creditOn()) n.text = withCredit(n.text)
    return n
  }
  if (n.image || n.video || n.document) {
    if (creditOn()) n.caption = withCredit(n.caption)
    if (imageOn() && !n.viewOnce) {
      if (n.image) n.image = await watermarkImage(await fromUrl(n.image, 12 * 1024 * 1024))
      if (n.video) n.video = await watermarkVideo(await fromUrl(n.video, 30 * 1024 * 1024))
    }
    return n
  }
  return c
}

function install(sock) {
  if (!sock || sock.__wmInstalled) return
  sock.__wmInstalled = true
  const orig = sock.sendMessage.bind(sock)
  sock.sendMessage = async (jid, content, ...rest) => {
    let c = content
    try { c = await decorate(jid, content) } catch (e) { console.error('[watermark]', e.message) }
    return orig(jid, c, ...rest)
  }
}

const _exports = { install, mark, withCredit, watermarkImage, watermarkVideo }

export default _exports
export { _exports as 'module.exports' }
