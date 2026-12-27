// .infosubdo <subdomain | subdomain.domain.com> — detail DNS record subdomain di Cloudflare (port Haimiya MD). Khusus owner.
// Wajib diisi di settings.js: global.cloudflareZoneId dan global.cloudflareApiToken (token minimal izin Zone:DNS:Read).
import axios from 'axios'

const API = 'https://api.cloudflare.com/client/v4'

export default {
  platform: 'whatsapp',
  name: 'infosubdo',
  alias: ['infosubdomain'],
  category: 'tools',
  owner: true,
  desc: 'Info detail subdomain Cloudflare (.infosubdo panel)',

  async run({ text, prefix, command, reply, react, config }) {
    const zoneId = config.get('cloudflareZoneId')
    const token = config.get('cloudflareApiToken')
    if (!zoneId || !token) return reply('❌ Cloudflare belum dikonfigurasi. Isi global.cloudflareZoneId dan global.cloudflareApiToken di settings.js.')
    const q = String(text || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '')
    if (!q) return reply(`📌 *Contoh:*\n${prefix}${command} panel\n${prefix}${command} panel.domainkamu.my.id`)

    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
    await react('🔍')
    try {
      let full = q
      if (!q.includes('.')) {
        const z = await axios.get(`${API}/zones/${zoneId}`, { headers, timeout: 20000 })
        if (!z.data.success) throw new Error((z.data.errors && z.data.errors[0] && z.data.errors[0].message) || 'Gagal membaca zona Cloudflare')
        full = `${q}.${z.data.result.name}`
      }
      const r = await axios.get(`${API}/zones/${zoneId}/dns_records`, { headers, params: { name: full, per_page: 20 }, timeout: 20000 })
      if (!r.data.success) throw new Error((r.data.errors && r.data.errors[0] && r.data.errors[0].message) || 'Gagal membaca DNS record')
      const records = r.data.result || []
      if (!records.length) { await react('❌'); return reply(`❌ Subdomain *${full}* tidak ditemukan!`) }

      const when = (t) => (t ? new Date(t).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }) : '-')
      const blocks = records.map((x) =>
        `📌 Domain: ${x.name}\n🔖 Tipe: ${x.type}\n🌐 Tujuan: ${x.content}\n🆔 Record ID: ${x.id}\n🛡️ Proxied: ${x.proxied ? '✅ (CDN Aktif)' : '❌ (Langsung ke IP)'}\n⏱️ TTL: ${x.ttl === 1 ? 'Auto' : `${x.ttl} detik`}\n📅 Dibuat: ${when(x.created_on)}\n📅 Dimodifikasi: ${when(x.modified_on)}`)
      await react('✅')
      return reply(`📋 *INFORMASI SUBDOMAIN*\n\n${blocks.join('\n\n')}\n\n🔗 *URL Akses:*\n• http://${records[0].name}\n• https://${records[0].name} ${records[0].proxied ? '(Aktif)' : '(Nonaktif, aktifkan proxied)'}`)
    } catch (e) {
      await react('❌')
      const msg = (e.response && e.response.data && e.response.data.errors && e.response.data.errors[0] && e.response.data.errors[0].message) || e.message
      return reply(`❌ Cloudflare API Error: ${msg}`)
    }
  }
}
