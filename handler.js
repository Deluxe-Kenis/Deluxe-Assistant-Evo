// Alur pesan: serialize -> cek prefix -> plugin dulu -> kalau tidak ada, jatuh ke case.js
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import config from './lib/config.js'
import loader from './lib/loader.js'
import { serialize } from './core/serialize.js'
import { guard } from './core/guard.js'
import { sessions } from './core/sessions.js'
import { passive } from './core/passive.js'
import { gates } from './core/gates.js'
const hm = require('./lib/haimiya-bridge.cjs')
const limit  = require('./lib/limit')
const users  = require('./lib/users')
import audioSticker from './lib/basic/audiosticker.js'
audioSticker.install() // supaya audio di stiker bersuara ikut terbaca

const _exports = async function handler(sock, msg) {
  const platform = sock.platform || 'whatsapp' // 'whatsapp' | 'telegram'
  if (platform === 'whatsapp' && msg.key.id?.startsWith('BAE5')) return // pesan yang dikirim bot sendiri (ID default Baileys)
  const m = platform === 'telegram' ? sock.serialize(msg) : serialize(sock, msg)
  if (platform === 'whatsapp') audioSticker.remember(msg.key.id, msg.message)

  if (await guard({ sock, m, config })) return

  if (await sessions({ sock, msg, m, config })) return

  const prefixes = [].concat(config.get('prefix') || ['.'])
  const prefix = prefixes.find((p) => m.text.startsWith(p))
  if (!prefix) { await passive({ sock, msg, m, config }); return hm.passive({ sock, msg, m, config }) }

  const [cmdRaw, ...args] = m.text.slice(prefix.length).trim().split(/\s+/)
  const command = (cmdRaw || '').toLowerCase()
  if (!command) return

  const access_ = await gates({ sock, m, config, command, prefix })
  if (!access_) return
  const { ids, isOwner, isPremium } = access_
  const mess = config.get('mess') || {}
  const reply = (text, mentions) => require('./lib/replystyle').send(sock, m, msg, text, { mentions: [].concat(mentions || []).filter((j) => typeof j === 'string'), command, platform })
  const isRegistered = isOwner || users.isRegistered(ids)

  const ctx = { sock, m, command, args, text: args.join(' '), prefix, isOwner, isPremium, isRegistered, platform, isGroup: m.isGroup, reply, config, mess }
  // Kompatibilitas plugin Haimiya MD (plugins/tools hasil port): msg, from, sender, body, react, isAdmin
  ctx.msg = msg
  ctx.from = m.chat
  ctx.sender = m.sender
  ctx.body = m.text
  ctx.pushname = m.pushName || ''
  ctx.react = (emoji) => sock.sendMessage(m.chat, { react: { text: emoji, key: msg.key } }).catch(() => {})
  ctx.isAdmin = false
  const hmPlugin = loader.findPlugin(command)
  if (hmPlugin && (hmPlugin.needsInfo || hmPlugin.admin) && m.isGroup && platform === 'whatsapp') {
    try {
      const meta = await sock.groupMetadata(m.chat)
      const me = new Set(ids.map((x) => String(x).split('@')[0].split(':')[0]))
      ctx.isAdmin = meta.participants.some((p) => p.admin && [p.id, p.lid, p.phoneNumber].filter(Boolean).some((x) => me.has(String(x).split('@')[0].split(':')[0])))
    } catch {}
  }

  // Wajib join saluran dulu (.wajibjoin on): owner, .sudahjoin, .owner, .ping dikecualikan; urutan: join -> daftar
  if (platform === 'whatsapp' && !isOwner && !['sudahjoin', 'verifjoin', 'sudahjoinsaluran', 'owner', 'ping', 'claimowner', 'jadiowner'].includes(command)) {
    const jg = require('./lib/joingate')
    if (jg.isOn() && !jg.isJoined(ids)) return jg.denied(ctx).catch((e) => console.error('[joingate]', e))
  }

  // Wajib .daftar dulu (kalau diaktifkan): owner & perintah daftar/unreg sendiri tetap boleh
  const EXEMPT = new Set(['daftar', 'register', 'reg', 'daftarcepat', 'quickreg', 'unreg', 'batalreg', 'unregister', 'owner', 'ping', 'claimowner', 'jadiowner'])
  if (config.get('requireRegister') && !isRegistered && !isPremium && !EXEMPT.has(command)) {
    return require('./lib/register').denied(ctx).catch((e) => console.error('[register]', e))
  }

  try { loader.findPlugin('logcommand')?.hook?.(sock, m, { command, text: ctx.text, isOwner }) } catch {} // .logcommand
  try {
    const plugin = loader.findPlugin(command)
    if (plugin) {
      if (plugin.platform && ![].concat(plugin.platform).includes(platform)) {
        return reply(`Fitur ini hanya tersedia di ${[].concat(plugin.platform).map((p) => p[0].toUpperCase() + p.slice(1)).join(' / ')}.`)
      }
      if (plugin.owner && !isOwner) return reply(mess.owner)
      if (plugin.premium && !isPremium) return reply(mess.premium || '✦ Fitur ini khusus *premium*.\nHubungi owner untuk upgrade (.owner).')
      if (plugin.group && !m.isGroup) return reply(mess.group)
      if (plugin.private && m.isGroup) return reply(mess.private)
      // Cek limit harian — hanya kalau plugin punya `limit: true`
      const unlimited = !!(isOwner || isPremium)
      if (plugin.limit && limit.isExhausted(ids, unlimited)) {
        const s = limit.status(ids, unlimited)
        return reply(`${mess.limit}\n> ◦  ᴛᴇʀᴘᴀᴋᴀɪ : *${s.used}/${s.max}*`)
      }
      if (plugin.limit) limit.add(ids, unlimited)
      try { require('./lib/botstats').record(command, m.sender, m.pushName) } catch {} // statistik .topcmd
      let pluginOk = false
      try {
        await require('./lib/uirich').run(ctx, plugin, () => plugin.run(ctx))
        pluginOk = true
      } catch (e) {
        if (plugin.limit) limit.refund(ids, unlimited)
        throw e
      }
      return
    }
    // tidak ada di Reze (plugin maupun case) -> coba fitur tambahan Rzplus (lib/rzplus.js)
    await require('./lib/uirich').run(ctx, null, async () => {
      if (await loader.getCase()(ctx) === false) (await require('./lib/rzplus').dispatch(ctx)) || await hm.dispatch(ctx)
      else try { require('./lib/botstats').record(command, m.sender, m.pushName) } catch {} // perintah dari case.js (statistik .topcmd)
    })
  } catch (e) {
    console.error(`[cmd:${command}]`, e)
    try { require('./lib/errorlog').log(`cmd:${command}`, e, { Perintah: command, Pengirim: m.sender, Chat: m.chat }) } catch {} // .error
    // tampilkan perintah + server yang gagal, supaya sumber masalahnya kelihatan
    let server = ''
    try { if (e.config?.url) server = new URL(e.config.url, e.config.baseURL).host } catch {}
    const st = e.response?.status
    const ket = st >= 520 && st <= 530 ? '\nServer sumber fitur ini sedang mati, bukan botnya.' : ''
    reply(`${mess.error}\n${e.message}\nPerintah: ${command}${server ? `\nServer: ${server}` : ''}${ket}`).catch(() => {})
  }
}

export default _exports
export { _exports as 'module.exports' }
