// helper bersama untuk fitur mockup yang dipindah dari FURINA-MD
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas'

export { createCanvas, loadImage, GlobalFonts }
export const FONT_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fonts')
export const CACHE = path.join(process.cwd(), 'tmp', 'canvas-assets')

export async function getBuf(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(30000) })
  if (!r.ok) throw new Error(`HTTP ${r.status} saat mengambil aset (${url})`)
  return Buffer.from(await r.arrayBuffer())
}
// font dari URL, di-cache di tmp/canvas-assets
export async function remoteFont(family, url, file) {
  fs.mkdirSync(CACHE, { recursive: true })
  const p = path.join(CACHE, file)
  if (!fs.existsSync(p)) fs.writeFileSync(p, await getBuf(url))
  GlobalFonts.registerFromPath(p, family)
}
export function localFont(family, file) {
  GlobalFonts.registerFromPath(path.join(FONT_DIR, file), family)
}
export const sockOf = (ctx, m) => ctx.sock || ctx.conn || global.mainSock
export async function react(sock, m, emoji) {
  try { await sock.sendMessage(m.chat, { react: { text: emoji, key: m.key } }) } catch {}
}
// gambar dari pesan ini atau pesan yang di-reply (Buffer) — null kalau tidak ada gambar
export async function imageFrom(m) {
  const q = m.quoted ? m.quoted : m
  const mime = (q.msg || q).mimetype || q.mimetype || q.mtype || ''
  if (!/image/.test(mime)) return null
  return await q.download()
}
export async function ppBuffer(sock, jid) {
  try { const u = await sock.profilePictureUrl(jid, 'image'); return await getBuf(u) } catch { return null }
}
export function circle(ctx, img, cx, cy, size) {
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, size / 2, 0, Math.PI * 2); ctx.closePath(); ctx.clip()
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, cx - size / 2, cy - size / 2, size, size); ctx.restore()
}
export const send = (sock, m, image, caption, extra = {}) => sock.sendMessage(m.chat, { image, caption, ...extra }, { quoted: m })
