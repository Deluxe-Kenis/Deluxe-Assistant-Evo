// Auto JPM: kirim pesan ke semua grup secara berkala (owner). Tersimpan, lanjut otomatis setelah bot restart.
//   .autojpm on <interval> <teks>     interval: 30m, 2h, 90s (tanpa satuan = menit, minimal 1 menit)
//   .autojpmtag on <interval> <teks>  sama, tapi hidetag
//   .autojpm off | .stopautojpm       matikan
//   .autojpm                          lihat status
//   .blautojpm add|del|list           blacklist KHUSUS auto (di luar blacklist JPM biasa)
// Auto JPM hanya teks. Grup di blacklist JPM & blacklist auto dilewati.
import jpm from '../../lib/group/jpm.js'

const MIN = 60e3
let tickRunning = false

async function tick(sock) {
  const a = jpm.cfg().auto
  if (!a?.on || tickRunning || jpm.isBusy()) return
  tickRunning = true
  jpm.begin('autojpm')
  try {
    const targets = await jpm.groups(sock, { auto: true })
    await jpm.loop(targets, a.tag ? jpm.cfg().delayJpmTag : jpm.cfg().delayJpm, async (g) => {
      let mentions
      if (a.tag) {
        let parts = g.participants
        if (!parts?.length) parts = (await sock.groupMetadata(g.id).catch(() => null))?.participants || []
        mentions = parts.map((p) => p.id)
      }
      return sock.sendMessage(g.id, { text: a.text, ...(mentions ? { mentions } : {}) })
    })
  } catch (e) { console.error('[autojpm]', e?.message || e) } finally { jpm.end(); tickRunning = false }
}

function start(sock) {
  stop()
  const a = jpm.cfg().auto
  if (!a?.on) return
  jpm.state.timer = setInterval(() => tick(sock), a.interval)
  if (jpm.state.timer.unref) jpm.state.timer.unref()
}
function stop() { if (jpm.state.timer) clearInterval(jpm.state.timer); jpm.state.timer = null }

export default {
  platform: 'whatsapp',
  name: 'autojpm',
  alias: ['autojpmtag', 'stopautojpm', 'blautojpm'],
  category: 'jpm',
  owner: true,
  desc: 'JPM otomatis berkala (.autojpm on <interval> <teks>, off, .blautojpm)',

  init(sock) { start(sock) }, // lanjut setelah restart / reconnect

  async run({ sock, m, command, args, text, reply, prefix }) {
    if (command === 'blautojpm') {
      const [act = '', ...rest] = text.trim().split(/\s+/)
      const list = jpm.cfg().blAuto
      const jids = rest.join('').split(',').map((v) => v.trim()).filter((v) => v.endsWith('@g.us'))
      const targets = jids.length ? jids : (m.isGroup ? [m.chat] : [])
      const a = act.toLowerCase()
      if (a === 'add' && targets.length) { jpm.setCfg('blAuto', [...new Set([...list, ...targets])]); return reply(`✅ Blacklist auto: total ${new Set([...list, ...targets]).size} grup.`) }
      if (['del', 'remove', 'hapus'].includes(a) && targets.length) { jpm.setCfg('blAuto', list.filter((j) => !targets.includes(j))); return reply('✅ Dihapus dari blacklist auto.') }
      if (a === 'list') return reply(list.length ? `*BLACKLIST AUTO JPM* (${list.length})\n\n${list.join('\n')}` : 'Blacklist auto JPM kosong.')
      return reply(`${prefix}blautojpm list\n${prefix}blautojpm add <jid1>,<jid2>\n${prefix}blautojpm del <jid1>,<jid2>\n(tanpa jid = grup ini)`)
    }

    const sub = (args[0] || '').toLowerCase()
    if (command === 'stopautojpm' || sub === 'off' || sub === 'stop') {
      stop(); jpm.setCfg('auto', { ...(jpm.cfg().auto || {}), on: false })
      return reply('❌ Auto JPM dimatikan.')
    }
    if (sub === 'on') {
      const interval = jpm.parseInterval(args[1])
      const body = args.slice(2).join(' ').trim() || m.quoted?.text || ''
      if (!interval || !body) return reply(`Format: ${prefix}${command} on <interval> <teks>\nContoh: ${prefix}${command} on 2h Promo hari ini!`)
      if (interval < MIN) return reply('❌ Interval minimal 1 menit.')
      jpm.setCfg('auto', { on: true, interval, text: body, tag: command === 'autojpmtag' })
      start(sock)
      return reply(`✅ Auto JPM${command === 'autojpmtag' ? ' hidetag' : ''} aktif tiap ${jpm.fmtMs(interval)}.\nPertama berjalan setelah ${jpm.fmtMs(interval)}. Matikan: ${prefix}autojpm off`)
    }
    const a = jpm.cfg().auto
    return reply(`*AUTO JPM* — ${a?.on ? '🟢 aktif' : '⚪ nonaktif'}\n` + (a?.on ? `• Interval : ${jpm.fmtMs(a.interval)}\n• Mode : ${a.tag ? 'hidetag' : 'teks'}\n• Pesan : ${a.text.slice(0, 80)}${a.text.length > 80 ? '…' : ''}\n` : '') + `\n${prefix}autojpm on <interval> <teks>\n${prefix}autojpmtag on <interval> <teks>\n${prefix}autojpm off`)
  }
}
