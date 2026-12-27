// .status — kondisi koneksi, trafik pesan keluar, dan resource bot (port Haimiya MD). Khusus owner.
import bs from '../../lib/botstats.js'
import loader from '../../lib/loader.js'
import config from '../../lib/config.js'
import _m121 from '../../lib/util.js'
const { runtime } = _m121

const bytes = (n) => {
  n = Number(n) || 0
  const u = ['B', 'KB', 'MB', 'GB']
  const i = Math.min(u.length - 1, n ? Math.floor(Math.log(n) / Math.log(1024)) : 0)
  return `${(n / 1024 ** i).toFixed(i ? 1 : 0)} ${u[i]}`
}
const pct = (a, b) => (b > 0 ? Math.min(100, Math.round((a / b) * 100)) : 0)
const barOf = (p, len = 10) => { const f = Math.round((p / 100) * len); return `${'█'.repeat(f)}${'░'.repeat(len - f)} ${p}%` }
const ago = (ms) => {
  const s = Math.max(0, Math.round(ms / 1000))
  return s < 60 ? `${s} dtk lalu` : s < 3600 ? `${Math.floor(s / 60)} mnt lalu` : `${Math.floor(s / 3600)} jam lalu`
}

export default {
  name: 'status',
  alias: ['botstatus'],
  category: 'main',
  owner: true,
  desc: 'Status bot: koneksi, trafik pesan keluar, RAM',

  async run({ sock, reply, platform }) {
    bs.install(sock) // kalau belum terpasang dari index.js, mulai hitung dari sekarang
    const o = bs.outgoing()
    const mem = process.memoryUsage()
    const connected = !!(sock && sock.user && sock.user.id)
    const number = connected ? String(sock.user.id).split('@')[0].split(':')[0] : '-'
    const st = bs.getStats()
    let fitur = 0
    try { fitur = loader.getEntries().length } catch {}
    const mode = String(config.get('mode') || 'public')

    let out =
`╭━━━〔 *STATUS BOT* 〕━━━⬣
┃ ✦ Kondisi : ${connected ? '🟢 Terhubung' : '🔴 Terputus'}
╰━━━━━━━━━━━━━━━━⬣

╭─▣「 *KONEKSI* 」▣─╮
│ ✦ Platform : ${platform || 'whatsapp'}
│ ✦ Nomor : ${number}
│ ✦ Mode : ${mode}
│ ✦ Uptime : ${runtime(process.uptime())}
│ ✦ Sambung ulang : ${Math.max(0, o.reconnects - 1)}x
╰─➤

╭─▣「 *PESAN KELUAR* 」▣─╮
│ ✦ 1 menit : ${o.m1}
│ ✦ Chat tersibuk : ${o.busiest} per menit
│ ✦ 5 menit : ${o.m5}
│ ✦ 1 jam : ${o.m60}
│ ✦ Total sejak start : ${o.total}
│ ✦ Pesan ringan : ${o.light}
│ ✦ Gagal kirim : ${o.failed}
│ ✦ Terakhir kirim : ${o.lastAt ? ago(Date.now() - o.lastAt) : '-'}
│ ✦ Rata-rata kirim : ${o.avgMs} ms
╰─➤

╭─▣「 *RESOURCE* 」▣─╮
│ ✦ RAM proses : ${bytes(mem.rss)}
│ ✦ Heap : ${bytes(mem.heapUsed)} / ${bytes(mem.heapTotal)}
│   ${barOf(pct(mem.heapUsed, mem.heapTotal))}
│ ✦ Fitur aktif : ${fitur}
│ ✦ Command diproses : ${st.total.toLocaleString('id-ID')} (hari ini ${st.today.toLocaleString('id-ID')})
╰─➤`
    if (o.lastError) out += `\n\n⚠️ Error kirim terakhir (${ago(Date.now() - o.lastError.t)}):\n${o.lastError.msg}`
    return reply(out)
  }
}
