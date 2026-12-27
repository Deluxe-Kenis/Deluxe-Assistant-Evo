// cr: haimiya md saca + fallback engine haimiya (jaky.dev)
/**
 * © Kureza MD — Haimiya MD V1
 * Netflix Token Generator (.nftoken, .netflixtoken, .nftv)
 *
 * Fallback chain (urutan):
 *   1. vamxapi.my.id/api/v1/tools/netflix-token  (primary — butuh VAMX_API_KEY)
 *   2. api.jaky.dev/v1/tools/netflix              (fallback 1 — butuh jakyKey / JAKY_KEY di env)
 *   3. api-haimiya.clutch.ai.id/apkprem/netflix    (fallback 2 — tanpa key khusus)
 *
 * Kalau primary sukses → pakai hasilnya.
 * Kalau primary gagal (timeout / 4xx / no-key) → coba fallback 1.
 * Kalau fallback 1 gagal → coba fallback 2.
 * Semua gagal → reply error.
 */

const axios = require('axios');
const path  = require('path');

// netflixJaky.js ada di lib/haimiya/ (satu level di atas plugins/tools/)
const {
    fetchNetflixWithFallback,
    fetchNetflixCountries,
    formatExpiryWIB,
} = require(path.join(__dirname, '../../netflixJaky.js'));

// ─── HELPER: build caption dari data token ────────────────────────────────────

function buildCaption(nftoken, pc, android, tv, source, cookie, extra = {}) {
    const srcLabel = source ? `\n│ 🌐 *Source:* ${source}` : '';
    const expiryLabel = extra.expiryFormatted ? `\n│ ⏱ *Expires:* ${extra.expiryFormatted}` : '';
    const planLabel = extra.plan ? `\n│ 📦 *Plan:* ${extra.plan}` : '';
    const countryLabel = extra.country ? `\n│ 🌍 *Country:* ${extra.country}` : '';

    let caption = `╭─── *NETFLIX TOKEN* ───\n`;
    caption += `│ ✅ *Berhasil Dibuat*${srcLabel}${countryLabel}${planLabel}${expiryLabel}\n│\n`;
    caption += `│ *NFToken:*\n│ ${nftoken}\n│\n`;
    caption += `│ *Auto Login Links:*\n`;
    caption += `│ 💻 PC      : ${pc || '-'}\n`;
    caption += `│ 📱 Android : ${android || '-'}\n`;
    caption += `│ 📺 Smart TV: ${tv || '-'}\n`;
    caption += `╰───────────────────`;
    if (cookie) caption += `\n\n*Cookie:* ${String(cookie).slice(0, 40)}...`;
    return caption;
}

// ─── PRIMARY: vamxapi ─────────────────────────────────────────────────────────

async function tryVamx(cookie, apiKey) {
    if (!apiKey) throw new Error('no-key');
    const { data } = await axios.post(
        'https://vamxapi.my.id/api/v1/tools/netflix-token',
        { cookie: cookie || '' },
        { headers: { 'x-api-key': apiKey, 'Content-Type': 'application/json' }, timeout: 30000 }
    );
    if (!data || data.status === false) {
        throw new Error(data?.message || 'Respons vamxapi tidak valid');
    }
    const r = data.result || data.data || data;
    const nftoken = r.nftoken || r.token;
    if (!nftoken) throw new Error('Token kosong dari vamxapi');
    const links = r.links || r.urls || {};
    return {
        nftoken,
        pc:      links.pc || r.pc || r.pcLink || null,
        android: links.android || r.android || r.androidLink || null,
        tv:      links.tv || links.smarttv || r.tv || r.smartTvLink || null,
        cookie:  r.cookie || null,
        source:  'vamxapi.my.id',
    };
}

// ─── FALLBACK: api.jaky.dev (ported from haimiya) ────────────────────────────

async function tryJaky(country = 'US') {
    // jakyKey diiket ke global supaya fetchNetflixWithFallback bisa akses
    const envKey = process.env.JAKY_KEY || process.env.JAKY_API_KEY || '';
    if (envKey && !global.jakyKey) global.jakyKey = envKey;

    const res = await fetchNetflixWithFallback({ country, count: 1, explicitCountry: false });
    const d = res?.data?.[0];
    if (!d || (!d.token && !d.links?.pc)) throw new Error('Jaky tidak mengembalikan token');

    const rawToken = d.token;
    const links    = d.links || {};
    const enc      = encodeURIComponent(rawToken);
    return {
        nftoken: rawToken,
        pc:      links.pc || links.browser || `https://www.netflix.com/login?nftoken=${enc}`,
        android: links.android || links.mobile || `https://netflix.com/unsupported?nftoken=${enc}`,
        tv:      links.tv || `https://netflix.com/tv2?nftoken=${enc}`,
        cookie:  null,
        source:  `${res.source || 'api.jaky.dev'} (fallback)`,
        plan:           d.plan || null,
        country:        d.country || country,
        expiryFormatted: d.expiryFormatted || formatExpiryWIB(d.expires) || null,
    };
}

// ─── HANDLER ──────────────────────────────────────────────────────────────────

let handler = async (m, { KUREZA, text, Reply, prefix, isCreator, isPremium, checkLimit, addLimit }) => {
    const react = (e) => KUREZA.sendMessage(m.chat, { react: { text: e, key: m.key } }).catch(() => {});
    const apiKey = process.env.VAMX_API_KEY || global.apikeyvamx || (global.apiKeys && global.apiKeys.vamx) || '';

    if (typeof checkLimit === 'function' && checkLimit(m.sender, isPremium, isCreator)) {
        return Reply(global.mess?.limit || '❌ Limit harian kamu habis!');
    }

    // .nftoken [CC] — argumen opsional: kode negara 2 huruf untuk jaky fallback
    const q = String(text || m.quoted?.text || '').trim();
    const countryArg = /^[a-z]{2}$/i.test(q) ? q.toUpperCase() : 'US';

    await react('⏳');

    let result = null;
    let lastErr = '';

    // 1. Primary: vamxapi
    if (apiKey) {
        try {
            result = await tryVamx(q, apiKey);
        } catch (err) {
            lastErr = err.message;
            console.warn('[NFTOKEN] vamxapi gagal, coba fallback jaky:', err.message);
        }
    } else {
        lastErr = 'VAMX_API_KEY tidak diisi';
        console.warn('[NFTOKEN] apiKey kosong, langsung fallback jaky');
    }

    // 2. Fallback: api.jaky.dev (via haimiya engine)
    if (!result) {
        try {
            result = await tryJaky(countryArg);
        } catch (err) {
            lastErr = err.message;
            console.warn('[NFTOKEN] jaky gagal:', err.message);
        }
    }

    // semua gagal
    if (!result) {
        await react('❌');
        return Reply(`❌ *Gagal generate NF Token*\n\n${lastErr}`);
    }

    const caption = buildCaption(
        result.nftoken,
        result.pc,
        result.android,
        result.tv,
        result.source,
        result.cookie,
        {
            plan:           result.plan,
            country:        result.country,
            expiryFormatted: result.expiryFormatted,
        }
    );

    if (typeof addLimit === 'function') addLimit(m.sender, isPremium, isCreator);
    await react('✅');
    return Reply(caption);
};

handler.command = ['nftoken', 'netflixtoken', 'nftv'];
handler.help    = ['nftoken [CC]  — CC opsional: kode negara 2 huruf, misal ID/US/GB'];
handler.tags    = ['tools'];
handler.limit   = true;

module.exports = handler;
