// Jembatan: menjalankan plugin downloader asal Rzx (ESM, folder lib/download/rzx) di dalam loader plugin Haimiya (CJS).
// Plugin Rzx tidak diubah; API m/sock/conn ala Rzx ditiru lewat shim di bawah.
const __dirname = import.meta.dirname
import path from 'path'
import _m18 from 'url'
const { pathToFileURL } = _m18

const DIR = path.join(__dirname, 'rzx', 'plugins', 'rzx-download')

// file, nama utama, alias, deskripsi
const MANIFEST = [
  ['aio2', 'aio2', [], 'Download all-in-one (TikTok/IG/FB/dll) versi 2'],
  ['cocofundl', 'cocofundl', [], 'Download video CocoFun'],
  ['dailymotiondl', 'dailymotiondl', ['dailymotion'], 'Download video Dailymotion'],
  ['dlit', 'dlit', [], 'Download video Instagram/TikTok'],
  ['douyin2', 'douyin2', [], 'Download video Douyin (server 2)'],
  ['drivedl', 'drivedl', ['gdrive', 'googledrive'], 'Download file Google Drive'],
  ['githubdl', 'githubdl', ['gitclone', 'github'], 'Download repository GitHub sebagai ZIP'],
  ['igmp3', 'igaudio', ['igmp3'], 'Ambil audio dari Reels Instagram'],
  ['likeedl', 'likeedl', ['likee'], 'Download video Likee'],
  ['pindl2', 'pindl2', [], 'Download Pinterest (server 2)'],
  ['rednotedl', 'rednotedl', ['rednote'], 'Download video/foto RedNote'],
  ['shopeedl', 'shopeedl', ['shopeevideo'], 'Download video Shopee'],
  ['snackvideodl', 'snackvideodl', ['snackvideo'], 'Download video SnackVideo'],
  ['soundcloud-dl', 'soundcloud-dl', ['scdl', 'soundcloud'], 'Download lagu SoundCloud'],
  ['terabox', 'terabox', ['teraboxdl'], 'Download video/file TeraBox'],
  ['threaddl', 'threaddl', ['threads'], 'Download foto/video Threads'],
  ['tiktok2', 'tiktok2', [], 'Download TikTok tanpa watermark (server 2)'],
  ['ttimg', 'ttimg', [], 'Ambil foto slide TikTok'],
  ['ttstiker3', 'ttstiker3', ['ttsticker3', 'stikerkomen', 'ttkomenstiker'], 'Stiker dari TikTok / komentar TikTok'],
  ['ttstory', 'ttstory', [], 'Download story TikTok dari username'],
  ['xhs', 'xhs', [], 'Download XiaoHongShu'],
  ['yt5so', 'yt5so', [], 'Download YouTube lewat yt5s'],
  ['ytmusic', 'ytmusic', [], 'Cari & download YouTube Music'],
  ['twitter', 'twitter', ['twitterdl', 'xdl'], 'Download video Twitter/X'],
  ['capcut', 'capcut', ['capcutdl'], 'Download video/template CapCut'],
  ['sfile', 'sfile', [], 'Cari & download file dari Sfile'],
  ['spdown', 'spdown', ['spotifydl'], 'Download lagu Spotify + lirik'],
  ['telesticker', 'telesticker', [], 'Ambil sticker pack Telegram jadi pack WhatsApp']
]

function fixQuoted(opts) {
  if (opts && opts.quoted && opts.quoted.__q) return { ...opts, quoted: opts.quoted.__q }
  return opts
}

function makeSock(sock) {
  const sendMessage = (jid, content, opts) => sock.sendMessage(jid, content, fixQuoted(opts || {}))
  const sendMedia = (jid, media, caption, quoted, opts = {}) => {
    const type = opts.type || 'document'
    const src = Buffer.isBuffer(media) ? media : { url: String(media) }
    const content = { [type]: src }
    if (caption && type !== 'audio') content.caption = caption
    if (opts.fileName) content.fileName = opts.fileName
    if (type === 'video') content.mimetype = opts.mimetype || 'video/mp4'
    else if (type === 'audio') content.mimetype = opts.mimetype || 'audio/mpeg'
    else if (type === 'document') content.mimetype = opts.mimetype || 'application/octet-stream'
    else if (opts.mimetype) content.mimetype = opts.mimetype
    if (opts.contextInfo) content.contextInfo = opts.contextInfo
    return sock.sendMessage(jid, content, quoted ? { quoted: quoted.__q || quoted } : {})
  }
  const reply = (jid, text, quoted) => sock.sendMessage(jid, { text: String(text) }, quoted ? { quoted: quoted.__q || quoted } : {})
  return new Proxy(sock, {
    get(t, p) {
      if (p === 'sendMessage') return sendMessage
      if (p === 'sendMedia') return sendMedia
      if (p === 'reply') return reply
      const v = t[p]
      return typeof v === 'function' ? v.bind(t) : v
    }
  })
}

function makeM(ctx, sock) {
  const { m, text = '', args = [], prefix = '.', command = '', reply } = ctx
  const key = m.msg?.key || m.key
  const base = {
    __q: m.msg || { key, message: m.msg?.message },
    chat: m.chat, sender: m.sender, key, message: m.msg?.message, msg: m.msg,
    quoted: m.quoted, text: String(text || ''), body: String(text || ''), args, prefix, command,
    pushName: m.pushName || '', isGroup: !!m.isGroup,
    reply: (v) => reply(typeof v === 'string' ? v : String(v)),
    react: (emoji) => sock.sendMessage(m.chat, { react: { text: emoji, key } }).catch(() => null)
  }
  return new Proxy(base, { get: (t, p) => (p in t ? t[p] : m[p]) })
}

function build([file, name, alias, desc]) {
  return {
    name,
    alias,
    category: 'download',
    desc,
    async run(ctx) {
      const { sock, m, text = '', args = [], prefix = '.', command = name, reply } = ctx
      let mod
      try {
        mod = await import(pathToFileURL(path.join(DIR, file + '.js')).href)
      } catch (e) {
        console.error('[rzx-bridge] gagal load', file, '-', e.message)
        return reply(`Fitur ini belum siap dipakai (${e.message.split('\n')[0]}). Pastikan dependensi sudah di-install: npm install`)
      }
      const handler = mod.default
      const conn = makeSock(sock)
      const mm = makeM(ctx, sock)
      try {
        return await handler(mm, {
          ...ctx,
          sock: conn, conn, text: String(text || ''), args, prefix, usedPrefix: prefix, command,
          jid: m.chat, reply: ctx.reply, isOwner: !!ctx.isOwner, isAdmin: !!ctx.isAdmin
        })
      } catch (e) {
        // plugin gaya lama melempar string (mis. petunjuk pemakaian) -> dibalas apa adanya
        const msg = typeof e === 'string' ? e : (e && e.message) || 'Terjadi kesalahan'
        if (typeof e !== 'string') console.error('[rzx-bridge]', name, '-', msg)
        return reply(msg)
      }
    }
  }
}

const _exports = MANIFEST.map(build)

export default _exports
export { _exports as 'module.exports' }
