// Fitur daftar ala Haimiya MD: banner "akses ditolak" + tombol Daftar Cepat, dan banner "daftar berhasil".
// Banner digambar di lib/registerCanvas.js. Kalau canvas gagal, otomatis kirim teks saja.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import config from './config.js'
import users from './users.js'

function now() {
  const d = new Date(), timeZone = 'Asia/Jakarta'
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(d).map((x) => [x.type, x.value]))
  return {
    tanggal: d.toLocaleDateString('id-ID', { timeZone, weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }),
    waktu: `${p.hour}:${p.minute}:${p.second} WIB`
  }
}

// nomor asli kalau ada (pengirim bisa berupa LID)
const numberOf = (m) => String([...m.altIds, m.sender].find((x) => String(x).endsWith('@s.whatsapp.net')) || m.sender).split('@')[0].split(':')[0]
const avatar = (ctx) => ctx.platform === 'whatsapp' ? ctx.sock.profilePictureUrl(ctx.m.sender, 'image').catch(() => null) : null

async function banner(fn, data) {
  try { return await require('./registerCanvas')[fn](data) } catch (e) { console.error('[register:banner]', e.message); return null }
}

async function send(ctx, image, text) {
  const content = image ? { image, caption: text } : { text }
  return ctx.sock.sendMessage(ctx.m.chat, { ...content, mentions: [ctx.m.sender] }, { quoted: ctx.m.msg })
}

async function denied(ctx) {
  const { m, prefix: p, sock, platform } = ctx
  const text = `\`⌜ ᴀᴄᴄᴇs ᴅᴇɴɪᴇᴅ ⌟\`
> ◦  ɪɴғᴏ : _*ʟᴜ ʙᴇʟᴜᴍ ᴛᴇʀᴅᴀғᴛᴀʀ ᴅɪ ʙᴏᴛ*_
> ◦  sᴛᴀᴛᴜs : *sɪʟᴀʜᴋᴀɴ ᴅᴀғᴛᴀʀ ᴛᴇʀʟᴇʙɪʜ ᴅᴀʜᴜʟᴜ*
> ◦  ᴄᴀʀᴀɴʏᴀ : _*ᴄʟɪᴄᴋ ᴛᴏᴍʙᴏʟ ᴅᴀғᴛᴀʀ ᴄᴇᴘᴀᴛ ᴀᴛᴀᴜ ᴋᴇᴛɪᴋ ${p}ᴅᴀғᴛᴀʀ ɴᴀᴍᴀ,ᴜᴍᴜʀ*_
> ◦  ᴄᴏɴᴛᴏʜ : *${p}ᴅᴀғᴛᴀʀ ʙᴜᴅɪ, 18*`
  const image = await banner('generateAccessDeniedCanvas', { nama: m.pushName, nomor: numberOf(m), ppUrl: await avatar(ctx), ...now() })

  if (platform === 'telegram') {
    if (image) await send(ctx, image, text)
    return sock.sendMessage(m.chat, { text: image ? 'Tekan tombol untuk daftar:' : text, tgButtons: [[{ text: '⚡ Daftar Cepat', data: `${p}daftarcepat` }]] })
  }
  // Button interactive (buttonsMessage), tampil di bawah banner
  try {
    const baileys = require('@whiskeysockets/baileys')
    const head = image
      ? { headerType: 4, imageMessage: (await baileys.prepareWAMessageMedia({ image }, { upload: sock.waUploadToServer })).imageMessage }
      : { headerType: 1 }
    const btn = (label, id) => ({ buttonId: id, buttonText: { displayText: label }, type: 1,
      nativeFlowInfo: { name: 'quick_reply', paramsJson: JSON.stringify({ display_text: label, id }) } })
    await require('./menustyle').relay(ctx, {
      buttonsMessage: {
        ...head, contentText: text, footerText: `© ${config.get('botName')} • ${config.get('credit') || 'Haimiya MD'}`,
        buttons: [btn('Daftar Cepat', `${p}daftarcepat`), btn('Hubungi Owner', `${p}owner`)],
        contextInfo: { mentionedJid: [m.sender] }
      }
    })
  } catch (e) {
    console.error('[register:button]', e.message)
    await send(ctx, image, text)
  }
}

async function complete(ctx, name, age) {
  const { m, prefix, isOwner, isPremium } = ctx
  const data = users.register([m.sender, ...m.altIds], { name, age })
  const status = isOwner ? 'OWNER' : isPremium ? 'PREMIUM' : 'FREE'
  const t = now()
  const text = `\`⌜ ᴅᴀғᴛᴀʀ ʙᴇʀʜᴀsɪʟ ⌟\`
> ◦  ɴᴀᴍᴀ : *${data.name}*
> ◦  ᴜᴍᴜʀ : *${data.age} ᴛᴀʜᴜɴ*
> ◦  sᴛᴀᴛᴜs : *${status}*
> ◦  ᴛᴀɴɢɢᴀʟ : *${t.tanggal}*
> ◦  ᴍᴇɴᴜ : _*ᴋᴇᴛɪᴋ ${prefix}ᴍᴇɴᴜ ᴜɴᴛᴜᴋ ᴍᴜʟᴀɪ*_`
  const image = await banner('generateRegSuccessCanvas', {
    nama: data.name, umur: data.age, nomor: numberOf(m), maskPhone: m.isGroup,
    status, userKe: users.list().length, ppUrl: await avatar(ctx), ...t
  })
  return send(ctx, image, text)
}

const already = (ctx) => {
  const u = users.get([ctx.m.sender, ...ctx.m.altIds])
  if (u) return ctx.reply(`Kamu sudah terdaftar sebagai *${u.name}* (${u.age} tahun).\nUntuk daftar ulang, ketik ${ctx.prefix}unreg dulu.`)
}

const _exports = { denied, complete, already }

export default _exports
export { _exports as 'module.exports' }
