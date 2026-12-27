// Compatibility layer for migrated Haimiya MD canvas plugins; deliberately scoped to canvas modules.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const module = { exports: {} }
const exports = module.exports
import fs from 'fs'
import path from 'path'
const config = { sticker: { packname: 'Kureza', author: 'Kureza' } }
function te(prefix='.', command='canvas', name='') { return `Gagal menjalankan ${prefix}${command}. Coba lagi.` }
function enhance(m, ctx={}) {
  const sock = ctx.sock || ctx.conn || global.mainSock
  const key = m?.key || m?.msg?.key
  const text = String(ctx.text ?? m?.text ?? '')
  const prefix = ctx.prefix || m?.prefix || '.'
  const command = ctx.command || m?.command || ''
  const reply = ctx.reply || m?.reply || (async t => sock?.sendMessage?.(m.chat,{text:String(t)},{quoted:m.msg||m}))
  const react = m?.react || (async e => key && sock?.sendMessage?.(m.chat,{react:{text:e,key}}))
  return Object.assign(Object.create(Object.getPrototypeOf(m||{})||Object.prototype),m||{}, {
    text, body:text, args: (m && m.args) || text.split(/\s+/).filter(Boolean), prefix, command, reply, react,
    download: m?.download?.bind(m),
    quoted: m?.quoted,
    msg: m?.msg || m,
    sender: m?.sender || ctx.sender,
    pushName: m?.pushName || ctx.pushName || 'User',
    isGroup: m?.isGroup ?? String(m?.chat||'').endsWith('@g.us'),
    mentionedJid: m?.mentionedJid || ctx.mentionedJid || []
  })
}
function wrapPlugin(cfg, handler) {
  const fn = async (m, ctx={}) => handler(enhance(m,ctx), { ...ctx, sock:ctx.sock||ctx.conn||global.mainSock, conn:ctx.conn||ctx.sock||global.mainSock, config, reply:ctx.reply || m.reply })
  fn.command = [cfg.name, ...(cfg.alias||[])].map(x=>String(x).toLowerCase())
  fn.tags = [cfg.category || 'canvas']; fn.help=[cfg.usage||cfg.name]; fn.description=cfg.description||cfg.desc||''
  fn.owner=!!cfg.isOwner; fn.premium=!!cfg.isPremium; fn.group=!!cfg.isGroup; fn.private=!!cfg.isPrivate
  return fn
}
function mergePlugins(category,...plugins) {
  const fn=async (m,ctx={})=>{ const cmd=String(ctx.command||m.command||'').toLowerCase(); const p=plugins.find(x=>(x.command||[]).includes(cmd)); return p ? p(m,ctx) : false }
  fn.command=[...new Set(plugins.flatMap(p=>p.command||[]))]; fn.tags=[category||'canvas']; fn.description=plugins.map(p=>p.description).filter(Boolean).join('; '); return fn
}
function oneCommand(plugin, command) {
  const fn=async(m,ctx={})=>plugin(m,ctx); fn.command=[String(command).toLowerCase(),...(plugin.command||[]).filter(x=>x!==String(command).toLowerCase())]; fn.tags=plugin.tags||['canvas']; fn.description=plugin.description||''; fn.help=plugin.help||[command]; return fn
}
function adapt(handler, opts={}) {
  const fn=async(m,ctx={})=>handler(enhance(m,ctx),{...ctx,conn:ctx.conn||ctx.sock||global.mainSock,sock:ctx.sock||ctx.conn||global.mainSock})
  fn.command=handler.command instanceof RegExp ? ['levelcard'] : [].concat(handler.command||[]).map(x=>String(x).toLowerCase()); fn.tags=[opts.category||'canvas']; fn.help=handler.help||['levelcard']; fn.description='Kartu level pengguna'; return fn
}
function canvasRoundedRectPath(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath()}
function canvasDrawAvatar(ctx,img,x,y,size){ctx.save();ctx.beginPath();ctx.arc(x+size/2,y+size/2,size/2,0,Math.PI*2);ctx.clip();ctx.drawImage(img,x,y,size,size);ctx.restore()}
async function canvasGetAvatarBuffer(sock,jid){try{const u=await sock.profilePictureUrl(jid,'image');const axios=require('axios');const r=await axios.get(u,{responseType:'arraybuffer',timeout:12000});return Buffer.from(r.data)}catch{return defaultAvatar()}}
function defaultAvatar(){return Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/f3sAAAAASUVORK5CYII=','base64')}
function rpgStore(){const db=global.db?.data||global.db||{};return {users:db.users||{}}}
function xpRange(level,mult=1){const n=Math.max(0,Number(level)||0);const min=n===0?0:Math.round(Math.pow(n,2.8)*mult)+1;const max=Math.round(Math.pow(n+1,2.8)*mult);return {min,max,xp:max-min}}
const exportsObj={config,te,wrapPlugin,mergePlugins,oneCommand,adapt,defaultAvatar,canvasRoundedRectPath,canvasDrawAvatar,canvasGetAvatarBuffer,rpgStore,xpRange}
exports.config=config
exports.te=te
exports.wrapPlugin=wrapPlugin
exports.mergePlugins=mergePlugins
exports.oneCommand=oneCommand
exports.adapt=adapt
exports.defaultAvatar=defaultAvatar
exports.canvasRoundedRectPath=canvasRoundedRectPath
exports.canvasDrawAvatar=canvasDrawAvatar
exports.canvasGetAvatarBuffer=canvasGetAvatarBuffer
exports.rpgStore=rpgStore
exports.xpRange=xpRange

// ---- Tambahan untuk fitur canvas Rzx v16 (rbRegister/rbRun, upload, profil) ----
const _rbFeatures = new Map()
function rbRegister(name, factory) { _rbFeatures.set(name, { factory, value: null }) }
async function rbRun(name, m, ctx = {}) {
  const f = _rbFeatures.get(name)
  if (!f) throw new Error('fitur tidak ditemukan: ' + name)
  if (!f.value) f.value = Promise.resolve(f.factory({ rbG: global, rbLib: async () => ({}) })).catch(e => { f.value = null; throw e })
  const plugin = await f.value
  return plugin(m, ctx)
}
function wrapClassic(h) {
  const fn = async (m, ctx = {}) => {
    const e = enhance(m, ctx)
    const sock = ctx.sock || ctx.conn || global.mainSock
    return h(e, { ...ctx, sock, conn: sock, usedPrefix: ctx.prefix || e.prefix, args: e.args, quoted: e.quoted || e, q: ctx.text })
  }
  fn.command = [].concat(h.command || []).map(x => String(x).toLowerCase()); fn.tags = h.tags || ['maker']; fn.help = h.help || []
  fn.owner = !!h.owner; fn.premium = !!h.premium; fn.group = !!h.group; fn.private = !!h.private
  return fn
}
async function getProfileBuffer(sock, jid) {
  try {
    const url = await sock.profilePictureUrl(jid, 'image')
    if (url) { const r = await require('axios').get(url, { responseType: 'arraybuffer', timeout: 30000 }); return Buffer.from(r.data) }
  } catch {}
  return null
}
async function uploadToTmpFilesOrg(buffer) {
  try {
    const FormData = require('form-data'), axios = require('axios')
    const f = new FormData(); f.append('file', buffer, { filename: 'image.jpg', contentType: 'image/jpeg' })
    const r = await axios.post('https://tmpfiles.org/api/v1/upload', f, { headers: f.getHeaders() })
    return r.data.data.url.replace('tmpfiles.org/', 'tmpfiles.org/dl/')
  } catch (e) { console.log('Upload Error:', e.message); return null }
}
async function uploadToCatboxFile(buffer, filename = 'file.jpg') {
  const FormData = require('form-data'), axios = require('axios')
  const f = new FormData(); f.append('reqtype', 'fileupload')
  f.append('fileToUpload', buffer, { filename, contentType: /\.png$/i.test(filename) ? 'image/png' : /\.mp4$/i.test(filename) ? 'video/mp4' : 'image/jpeg' })
  const r = await axios.post('https://catbox.moe/user/api.php', f, { headers: f.getHeaders(), timeout: 30000 })
  const u = String(r.data || '').trim()
  if (!u.startsWith('http')) throw new Error('Invalid response')
  return u
}
async function reactTo(sock, m, emoji) { try { await sock.sendMessage(m.chat, { react: { text: emoji, key: m.key } }) } catch {} }
exports.rbRegister = rbRegister
exports.rbRun = rbRun
exports.wrapClassic = wrapClassic
exports.getProfileBuffer = getProfileBuffer
exports.uploadToTmpFilesOrg = uploadToTmpFilesOrg
exports.uploadToCatboxFile = uploadToCatboxFile
exports.reactTo = reactTo

// dipakai removebgvid (mode sticker): tulis packname/author ke webp
exports.addExifToWebp = async (buf, { packname, author } = {}) => require('./basic/sticker').setExif(buf, packname || global.packname || 'Haimiya MD', author || global.author || 'Haimiya MD')

const _exports = module.exports
export default _exports
export { _exports as 'module.exports' }
