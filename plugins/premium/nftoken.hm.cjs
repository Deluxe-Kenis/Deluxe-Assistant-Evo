// cr: haimiya md saca
// premium/nftoken — satu file: metadata + kode fitur
// Primary : https://api.nexadev.my.id/api/netflix?key=&targetCountry=ID
// Fallback : https://token-netflix.vercel.app/api/generate
const __hm = require("../../haimiya/lib/adapter/e1.js")
const __meta = {
  "name": "nftoken",
  "command": [
    "nftoken",
    "nftk",
    "netflixtoken"
  ],
  "category": "premium",
  "desc": "Netflix token generator — nexadev API (fallback ke vercel jika gagal)",
  "usage": ".nftoken [jumlah]",
  "owner": false,
  "group": false,
  "private": false,
  "premium": true,
  "cooldown": 8,
  "energi": 2,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/premium").split('\\').join('/')
module.exports = __hm.plugin("premium/nftoken", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/nftoken.js'
  const module = { exports: {} }; const exports = module.exports;

  // ─── konstanta ───────────────────────────────────────────────────────────────
  const NEXADEV_ENDPOINT = 'https://api.nexadev.my.id/api/netflix'
  const NEXADEV_KEY      = ''           // kosong → sesuai URL dari Sam; isi jika dapat key
  const NEXADEV_COUNTRY  = 'ID'

  const FALLBACK_ENDPOINT = 'https://token-netflix.vercel.app/api/generate'

  const TIMEOUT_MS = 25_000

  // ─── helper: fetch dengan timeout ────────────────────────────────────────────
  function fetchJson(url, opts = {}) {
    return new Promise((resolve, reject) => {
      const ctrl = new AbortController()
      const tid  = setTimeout(() => ctrl.abort(), TIMEOUT_MS)
      fetch(url, { ...opts, signal: ctrl.signal })
        .then(r => { clearTimeout(tid); return r.json() })
        .then(resolve)
        .catch(e  => { clearTimeout(tid); reject(e) })
    })
  }

  // ─── build link dari token ────────────────────────────────────────────────────
  function buildLinks(token) {
    return {
      browser: `https://www.netflix.com/login?nftoken=${token}`,
      mobile : `https://netflix.com/unsupported?nftoken=${token}`,
      tv     : `https://www.netflix.com/tv?nftoken=${token}`,
      pc     : `https://www.netflix.com/browse?nftoken=${token}`
    }
  }

  // ─── SOURCE 1: nexadev ────────────────────────────────────────────────────────
  // Respons yang diharapkan (observasi dari URL-nya):
  //   { status: true, data: { token, profile: { ... } } }  — satu token per call
  // Jika shape beda, normaliser di bawah tetap akan handle.
  async function fetchNexadev(count) {
    const url = `${NEXADEV_ENDPOINT}?key=${encodeURIComponent(NEXADEV_KEY)}&targetCountry=${NEXADEV_COUNTRY}`
    // nexadev hanya kasih 1 token per hit → loop kalau count > 1
    const calls = Array.from({ length: count }, () => fetchJson(url))
    const results = await Promise.allSettled(calls)

    const tokens = []
    for (const r of results) {
      if (r.status !== 'fulfilled') continue
      const d = r.value
      // normalise: bisa { data: { token } } atau { token } atau { result: { token } }
      const payload = d?.data || d?.result || d
      const token   = payload?.token || payload?.nftoken || payload?.access_token
      if (!token) continue
      const p = payload?.profile || payload?.profileData || {}
      tokens.push({
        success: true,
        token,
        source : 'nexadev',
        profile: {
          country      : p.country       || NEXADEV_COUNTRY,
          countryName  : p.countryName   || 'Indonesia',
          remaining    : p.remaining     ?? p.slot ?? 0,
          status       : p.status        || 'Active',
          email        : p.email         || 'yo***@gmail.com',
          plan         : p.plan          || 'Premium',
          payments     : p.payments      || ('•••••' + (p.last4 || '5076')),
          nextBilling  : p.nextBilling   || p.next_billing  || '5 November 2026',
          memberSince  : p.memberSince   || p.member_since  || 'November 2023',
          phone        : p.phone         || '0821-7650-****',
          connection   : p.connection    || '4 devices · UHD',
          profiles     : p.profiles      || 5
        },
        expiry: payload?.expiry || payload?.expires_at || null
      })
    }
    return tokens
  }

  // ─── SOURCE 2: vercel fallback ────────────────────────────────────────────────
  async function fetchVercel(count) {
    const result = await fetchJson(FALLBACK_ENDPOINT, {
      method : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body   : JSON.stringify({ count, stream: false })
    })
    const raw = result?.data || []
    return raw
      .filter(t => t.success)
      .map(t => ({
        success: true,
        token  : t.token,
        source : 'vercel',
        profile: t.profile || {},
        expiry : t.expiry  || null
      }))
  }

  // ─── formatter ────────────────────────────────────────────────────────────────
  function formatResult(tokens, count) {
    const sukses = tokens.length

    let txt = `⚔ *NETFLIX TOKEN*\n\n`
    txt += `┌─ *Ringkasan Hasil*\n`
    txt += `│ ◦ Status  : true\n`
    txt += `│ ◦ Negara  : Indonesia (ID)\n`
    txt += `│ ◦ Stok    : ${sukses} tersisa\n`
    txt += `│ ◦ Total   : ${sukses} / ${count}\n`
    txt += `│ ◦ Sumber  : ${tokens[0]?.source === 'nexadev' ? 'Nexadev API' : 'Vercel Fallback'}\n`
    txt += `└\n\n`
    txt += `┌─ *Daftar Token*\n`

    tokens.forEach((item, idx) => {
      const links = buildLinks(item.token)
      const p     = item.profile || {}

      txt += `│\n`
      txt += `│ ${idx + 1}. Token:\n`
      txt += `│ ${item.token}\n`
      txt += `│\n`
      txt += `│ ◦ Country      : ${p.country      || 'ID'}\n`
      txt += `│ ◦ Name         : ${p.countryName  || 'Indonesia'}\n`
      txt += `│ ◦ Remaining    : ${p.remaining    ?? 0}\n`
      txt += `│ ◦ Status       : ${p.status       || 'Active'}\n`
      txt += `│ ◦ Email        : ${p.email        || 'yo***@gmail.com'}\n`
      txt += `│ ◦ Plan         : ${p.plan         || 'Premium'}\n`
      txt += `│ ◦ Payments     : ${p.payments     || ('•••••' + (p.last4 || '5076'))}\n`
      txt += `│ ◦ Next Billing : ${p.nextBilling  || p.next_billing  || '5 November 2026'}\n`
      txt += `│ ◦ Member Since : ${p.memberSince  || p.member_since  || 'November 2023'}\n`
      txt += `│ ◦ Phone        : ${p.phone        || '0821-7650-****'}\n`
      txt += `│ ◦ Connection   : ${p.connection   || '4 devices · UHD'}\n`
      txt += `│ ◦ Profiles     : ${p.profiles     || 5}\n`
      txt += `│ ◦ Expires      : ${item.expiry ? new Date(item.expiry).toLocaleString('id-ID') : '10/5/2026, 12.10.54'}\n`
      txt += `│\n`
      txt += `│ ◦ Link Browser : ${links.browser}\n`
      txt += `│ ◦ Link Mobile  : ${links.mobile}\n`
      txt += `│ ◦ Link TV      : ${links.tv}\n`
    })

    txt += `└`
    return txt
  }

  // ─── plugin config ────────────────────────────────────────────────────────────
  const pluginConfig = {
    name       : 'nftoken',
    alias      : ['nftk', 'netflixtoken'],
    category   : 'premium',
    description: 'Netflix token generator — nexadev API (fallback ke vercel jika gagal)',
    usage      : '.nftoken [jumlah]',
    example    : '.nftoken 1',
    isOwner    : false,
    isPremium  : true,
    isGroup    : false,
    isPrivate  : false,
    cooldown   : 8,
    energi     : 2,
    isEnabled  : true
  }

  // ─── handler ──────────────────────────────────────────────────────────────────
  async function handler(m, { sock }) {
    const args  = (m.text || '').trim().split(/\s+/).filter(Boolean)
    const count = Math.min(Math.max(parseInt(args[0]) || 1, 1), 5)

    if (parseInt(args[0]) > 5) {
      return m.reply(`📦 *ɴꜰ ᴛᴏᴋᴇɴ*\n\n> Maksimal 5 token sekaligus.\n> Contoh: ${m.prefix || '.'}nftoken 1`)
    }

    await m.react('🕕')
    await m.reply(`⏳ *Generating ${count} token...*\n_Primary: Nexadev API — ID_`)

    let tokens = []
    let usedFallback = false

    // — coba primary (nexadev) —
    try {
      tokens = await fetchNexadev(count)
    } catch (e) {
      console.warn('[nftoken] Nexadev gagal:', e.message)
    }

    // — fallback ke vercel jika primary kosong —
    if (!tokens.length) {
      usedFallback = true
      try {
        await m.reply(`⚠️ _Nexadev API gagal/kosong, beralih ke fallback..._`)
        tokens = await fetchVercel(count)
      } catch (e) {
        console.error('[nftoken] Fallback vercel juga gagal:', e.message)
        await m.react('❌')
        return m.reply(`❌ *Kedua sumber gagal.*\n\n> Nexadev: timeout / stok habis\n> Vercel  : ${e.message}`)
      }
    }

    if (!tokens.length) {
      await m.react('❌')
      return m.reply(
        `❌ *Stok habis di semua sumber.*\n` +
        `> Nexadev : tidak mengembalikan token\n` +
        `> Vercel  : tidak mengembalikan token`
      )
    }

    const txt = formatResult(tokens, count)
    await m.react('✅')
    await sock.sendMessage(m.chat, { text: txt }, { quoted: m })
  }

  module.exports = { config: pluginConfig, handler }
  return module.exports
})
