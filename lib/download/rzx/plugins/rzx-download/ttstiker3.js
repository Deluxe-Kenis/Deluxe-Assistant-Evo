/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : 𝘾𝙍𝙀𝘼𝙏𝙊𝙍 : @rnzdzy_
 * © : 𝙒𝙃𝘼𝙏𝙎𝘼𝙋𝙋 : wa.me/6283165835004
 * © : 𝘾𝙃𝘼𝙉𝙉𝙀𝙇 : https://whatsapp.com/channel/0029Vb91zWW2UPBL81ZqwJ39
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

import { createRequire } from 'module';
import axios from 'axios';
import * as cheerio from 'cheerio';
import JSZip from 'jszip';

const require = createRequire(import.meta.url);

const API_COMMENT = 'https://www.tiktok.com/api/comment/list/';
const API_REPLY = 'https://www.tiktok.com/api/comment/list/reply/';
const COUNT = 50;
const DEFAULT_LIMIT = 30;
const HARD_MAX_LIMIT = 60;
const HARD_MAX_SINGLE = 15;
const DEFAULT_MAX_PAGES = 15;
const MAX_REPLY_THREADS = 40;
const SCAN_BUDGET_MS = 75_000;
const LIMIT_STATIC = 900_000;
const LIMIT_ANIM = 500_000;
const HARD_BYTES = 1_000_000;

const UA_POOL = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:125.0) Gecko/20100101 Firefox/125.0',
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
    'Mozilla/5.0 (Linux; Android 13; SM-G991B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36'
];

const CURSOR_BACKOFF = [0, 500, 1100, 2400, 4200, 7600];
const activeChats = new Set();
let cachedSharp;

function getSharp() {
    if (cachedSharp !== undefined) return cachedSharp;
    try {
        const mod = require('sharp');
        cachedSharp = mod?.default || mod;
    } catch (_) {
        cachedSharp = null;
    }
    return cachedSharp;
}

function sleep(ms) {
    return new Promise((res) => setTimeout(res, ms + Math.floor(Math.random() * 180)));
}

function nowIso() {
    return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function toIsoSec(unix) {
    const n = Number(unix);
    if (!Number.isFinite(n) || n <= 0) return null;
    return new Date(n * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function pickUa(attempt) {
    return UA_POOL[(attempt >= 0 ? attempt : 0) % UA_POOL.length];
}

function mkHeaders(ua, referer) {
    return {
        'User-Agent': ua,
        Accept: 'application/json, text/plain, */*',
        'Accept-Language': 'en-US,en;q=0.9,id;q=0.8',
        Referer: referer || 'https://www.tiktok.com/',
        Origin: 'https://www.tiktok.com'
    };
}

async function httpJson(url, params, referer, log, attempts = 6) {
    for (let i = 0; i < attempts; i++) {
        try {
            const res = await axios.get(url, {
                params,
                headers: mkHeaders(pickUa(i), referer),
                timeout: 25000,
                maxRedirects: 5,
                validateStatus: () => true
            });
            if (res.status === 200 && res.data && typeof res.data === 'object' && !Array.isArray(res.data)) {
                if ('comments' in res.data || 'has_more' in res.data || 'status_code' in res.data) return res.data;
                throw new Error('bukan payload komentar');
            }
            if (res.status === 429 || res.status === 403 || res.status >= 500) throw new Error('HTTP ' + res.status);
            if (typeof res.data === 'string') throw new Error('HTML saat mencoba API TikTok');
            throw new Error('HTTP ' + res.status);
        } catch (err) {
            if (log) log('warn', `httpJson gagal (${i + 1}/${attempts}): ${err.response ? 'HTTP ' + err.response.status : err.message}`);
            if (i < attempts - 1) await sleep(CURSOR_BACKOFF[Math.min(i + 1, CURSOR_BACKOFF.length - 1)]);
        }
    }
    return null;
}

function isTiktokHost(hostname) {
    return /^(?:www|m|vm|vt|t)\.tiktok\.com$/i.test(hostname) || /(?:^|\.)tiktok\.com$/i.test(hostname);
}

function extractVideoCandidate(text) {
    if (!text) return null;
    const patterns = [/(?:video|photo|v)\/(\d{6,})/, /item_id=(\d{6,})/, /aweme_id=(\d{6,})/, /player\/v1\/(\d{6,})/, /\/(\d{15,})/];
    for (const p of patterns) {
        const m = String(text).match(p);
        if (m) return m[1];
    }
    return null;
}

async function resolveTikTokUrl(input, log) {
    let asUrl;
    try {
        asUrl = new URL(/^https?:\/\//i.test(input) ? input : 'https://' + input);
    } catch (_) {
        throw new Error('URL TikTok tidak valid');
    }
    if (!isTiktokHost(asUrl.hostname)) throw new Error('URL bukan host TikTok: ' + asUrl.hostname);

    let videoId = extractVideoCandidate(asUrl.pathname) || extractVideoCandidate(asUrl.search);
    let author = (asUrl.pathname.match(/\/@([^/?]+)/) || [])[1] || null;
    let canonical = null;

    if (videoId && (asUrl.pathname.includes('/video/') || asUrl.pathname.includes('/photo/') || asUrl.pathname.includes('/player/'))) {
        canonical = `https://www.tiktok.com/@${author || 'user'}/video/${videoId}`;
    } else {
        let finalUrl = null;
        let html = null;
        try {
            const res = await axios.get(asUrl.toString(), {
                headers: mkHeaders(pickUa(0), 'https://www.tiktok.com/'),
                timeout: 30000,
                maxRedirects: 8,
                validateStatus: () => true,
                responseType: 'text'
            });
            finalUrl = res.request?.res?.responseUrl || null;
            html = typeof res.data === 'string' ? res.data : null;
            if (finalUrl) {
                videoId = videoId || extractVideoCandidate(finalUrl);
                author = author || (finalUrl.match(/\/@([^/?]+)/) || [])[1] || null;
            }
        } catch (err) {
            if (log) log('warn', 'redirect short-url gagal: ' + err.message);
        }

        if (!videoId && html) {
            try {
                const $ = cheerio.load(html);
                for (const sel of ['link[rel="canonical"]', 'meta[property="og:url"]']) {
                    const v = sel.startsWith('meta') ? $(sel).attr('content') : $(sel).attr('href');
                    if (v) {
                        videoId = extractVideoCandidate(v);
                        author = author || (new URL(v, 'https://www.tiktok.com/').pathname.match(/\/@([^/?]+)/) || [])[1] || null;
                    }
                    if (videoId) break;
                }
                if (!videoId) {
                    const m = html.match(/"(?:videoId|vid|awemeId|item_id|itemId)"\s*:\s*"?(\d{15,})"?/);
                    if (m) videoId = m[1];
                }
            } catch (err) {
                if (log) log('warn', 'parse HTML short-url gagal: ' + err.message);
            }
        }
        canonical = videoId ? `https://www.tiktok.com/@${author || 'user'}/video/${videoId}` : asUrl.toString();
    }

    if (!videoId) throw new Error('Tidak bisa menemukan video_id dari URL tersebut');
    return { videoId, author, canonical, inputUrl: input };
}

async function fetchVideoInfo(videoId, log) {
    const info = { video_url: null, video_id: videoId, author: null, title: null, thumbnail: null };
    try {
        const res = await axios.get('https://www.tiktok.com/oembed', {
            params: { url: 'https://www.tiktok.com/@user/video/' + videoId },
            headers: mkHeaders(UA_POOL[0], 'https://www.tiktok.com/'),
            timeout: 20000,
            validateStatus: () => true
        });
        if (res.status === 200 && res.data && typeof res.data === 'object') {
            info.title = res.data.title || null;
            info.author = (res.data.author_name || '').replace(/\s+/g, '').toLowerCase() || null;
            info.thumbnail = res.data.thumbnail_url || null;
        } else if (log) {
            log('warn', 'oembed HTTP ' + res.status);
        }
    } catch (err) {
        if (log) log('warn', 'oembed gagal: ' + err.message);
    }
    return info;
}

function eachResolution(bucket) {
    const out = [];
    if (!bucket || typeof bucket !== 'object') return out;
    for (const k of ['high_resolution_url', 'mid_resolution_url', 'low_resolution_url']) {
        const node = bucket[k];
        if (node && typeof node === 'object' && Array.isArray(node.url_list) && node.url_list.length > 0 && typeof node.url_list[0] === 'string') {
            out.push({ key: k, url: node.url_list[0], width: node.width ?? null, height: node.height ?? null });
        }
    }
    return out;
}

function collectAssets(node, out, depth, originKey) {
    if (!node || typeof node !== 'object' || depth > 4) return;
    if (out.length >= 24) return;
    if (Array.isArray(node)) {
        for (const v of node) collectAssets(v, out, depth + 1, originKey);
        return;
    }
    for (const k of Object.keys(node)) {
        let hitKey = originKey;
        if (node[k] === null || node[k] === undefined) continue;
        if (k === 'animated_url' || k === 'animation_url') hitKey = 'animated';
        else if (k === 'static_url' || k === 'image_url' || k === 'webp_url' || k === 'high_resolution_url') {
            hitKey = originKey === 'animated' ? 'animated' : 'static';
        }
        if (Array.isArray(node[k])) {
            const urls = node[k].filter((u) => typeof u === 'string' && /^https?:\/\//i.test(u));
            if (urls.length > 0) {
                out.push({ url: urls[0], urlAll: urls, width: null, height: null, via: hitKey || k, key: k });
                continue;
            }
        } else if (typeof node[k] === 'string' && /^https?:\/\//i.test(node[k])) {
            out.push({ url: node[k], width: null, height: null, via: hitKey || k, key: k });
            continue;
        } else if (typeof node[k] === 'object') {
            const rs = eachResolution(node[k]);
            if (rs.length > 0) {
                for (const r of rs) out.push({ url: r.url, width: r.width, height: r.height, via: hitKey || k, key: k });
                continue;
            }
        }
        collectAssets(node[k], out, depth + 1, hitKey);
    }
}

function extractStickerFromComment(c) {
    const holder =
        c.cmt_sticker_struct ||
        c.composer_sticker ||
        c.cmt_emote_struct ||
        c.sticker ||
        c.composer_emote ||
        c.emote ||
        c.gif_sticker ||
        null;
    if (!holder || typeof holder !== 'object') return null;
    const assets = [];
    collectAssets(holder, assets, 0, null);
    if (assets.length === 0) return null;
    const animated = assets.filter((a) => a.via === 'animated' || /\.awebp|\.lottie/i.test(a.url));
    const statics = assets.filter((a) => a.via !== 'animated' && !/\.awebp/i.test(a.url));
    const pool = animated.length > 0 ? animated : statics;
    const best = pool.find((a) => a.url) || pool[0];
    return {
        sticker_id: String(holder.id ?? holder.sticker_id ?? holder.emote_id ?? '') || null,
        sticker_type: holder.sticker_type ?? null,
        set_id: holder.set_id ?? null,
        name: holder.name || holder.sticker_display_name || null,
        url: best.url,
        width: best.width,
        height: best.height,
        animated_hint: animated.length > 0,
        animated_url: animated.length > 0 ? animated[0].url : null,
        static_url: statics.length > 0 ? statics[0].url : animated.length > 0 ? animated[0].url : null
    };
}

function isAnimatedWebp(buf) {
    if (!Buffer.isBuffer(buf) || buf.length < 16) return false;
    if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WEBP') return false;
    let off = 12;
    while (off < buf.length - 8) {
        const tag = buf.toString('ascii', off, off + 4);
        const size = buf.readUInt32LE(off + 4);
        if ((tag === 'VP8X' && (buf[off + 8] & 0x02) !== 0) || tag === 'ANIM' || tag === 'ANMF') return true;
        off += 8 + size + (size % 2);
    }
    return false;
}

function classifyBuffer(buf) {
    const info = { format: 'unknown', ext: 'bin', is_animated: false, width: null, height: null };
    if (!Buffer.isBuffer(buf) || buf.length < 16) return info;
    if (buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 && buf[8] === 0x57 && buf[9] === 0x45) {
        info.format = 'webp';
        info.ext = 'webp';
        info.is_animated = isAnimatedWebp(buf);
        const chunk = buf.toString('ascii', 12, 16);
        try {
            if (chunk === 'VP8X') {
                info.width = buf.readUintLE(24, 3) + 1;
                info.height = buf.readUintLE(27, 3) + 1;
            } else if (chunk === 'VP8 ') {
                info.width = buf.readUInt16LE(26) & 0x3fff;
                info.height = buf.readUInt16LE(28) & 0x3fff;
            } else if (chunk === 'VP8L' && buf[20] === 0x2f) {
                const b21 = buf[21];
                const b22 = buf[22];
                const b23 = buf[23];
                const b24 = buf[24];
                info.width = ((b21 & 0xff) | ((b22 & 0x3f) << 8)) + 1;
                info.height = ((b23 & 0xff) | ((b24 & 0x0f) << 8)) + 1;
            }
        } catch (_) {}
    } else if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) {
        info.format = 'gif';
        info.ext = 'gif';
        info.is_animated = true;
        try {
            info.width = buf.readUInt16LE(6);
            info.height = buf.readUInt16LE(8);
        } catch (_) {}
    } else if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
        info.format = 'png';
        info.ext = 'png';
        info.is_animated = buf.includes(Buffer.from('acTL'));
        try {
            info.width = buf.readUInt32BE(16);
            info.height = buf.readUInt32BE(20);
        } catch (_) {}
    } else if (buf[0] === 0xff && buf[1] === 0xd8) {
        info.format = 'jpeg';
        info.ext = 'jpg';
        info.is_animated = false;
        try {
            let i = 2;
            let guard = 0;
            while (i < buf.length - 8 && guard++ < 1024) {
                if (buf[i] !== 0xff) {
                    i++;
                    continue;
                }
                const marker = buf[i + 1];
                if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
                    info.height = buf.readUInt16BE(i + 5);
                    info.width = buf.readUInt16BE(i + 7);
                    break;
                }
                const len = buf.readUInt16BE(i + 2);
                i += 2 + len;
            }
        } catch (_) {}
    }
    return info;
}

async function downloadAsset(url, log, attempts = 4) {
    for (let i = 0; i < attempts; i++) {
        try {
            const res = await axios.get(url, {
                headers: mkHeaders(pickUa(i), 'https://www.tiktok.com/'),
                timeout: 40000,
                maxRedirects: 5,
                maxContentLength: 8 * 1024 * 1024,
                responseType: 'arraybuffer',
                validateStatus: () => true
            });
            const ct = String(res.headers?.['content-type'] || '').toLowerCase();
            if (res.status === 200 && res.data && res.data.length > 0) {
                if (ct.includes('text/html')) throw new Error('CDN kembalikan HTML');
                return Buffer.from(res.data);
            }
            throw new Error('HTTP ' + res.status);
        } catch (err) {
            if (log) log('warn', `unduh gagal (${i + 1}/${attempts}): ${err.message}`);
            if (i < attempts - 1) await sleep(CURSOR_BACKOFF[Math.min(i + 1, CURSOR_BACKOFF.length - 1)] + 400);
        }
    }
    return null;
}

function normalizeCommentUser(c) {
    const u = (c && c.user) || {};
    return {
        user_id: String(u.uid ?? u.user_id ?? '') || null,
        username: u.unique_id ?? u.uniqueId ?? u.username ?? null,
        nickname: u.nickname ?? null
    };
}

function normalizeParent(raw) {
    const s = raw == null ? '' : String(raw);
    if (!s || s === '0' || s === 'null' || s === 'undefined') return null;
    return s;
}

function createCtx(opts, startedAt) {
    return {
        seen: new Set(),
        seenStickerUrls: new Set(),
        scanned: 0,
        rootScanned: 0,
        replyScanned: 0,
        threads: [],
        entries: [],
        root: { pages: 0, cursor: 0, has_more: false, verification: false },
        replyQueueDone: 0,
        startedAt,
        opts
    };
}

function inspectComment(ctx, c, parentCid, scope) {
    if (!c || c.cid === undefined || c.cid === null) return;
    const cid = String(c.cid);
    if (ctx.seen.has(cid)) return;
    ctx.seen.add(cid);
    if (scope === 'root') ctx.rootScanned++;
    else ctx.replyScanned++;
    ctx.scanned++;

    if (Number(c.reply_comment_total) > 0 && parentCid == null) {
        ctx.threads.push({ cid, total: Number(c.reply_comment_total) });
    }

    const st = extractStickerFromComment(c);
    if (!st || !st.url) return;

    const dedupeKey = st.sticker_id || st.url;
    if (ctx.opts.dedupe !== false && ctx.seenStickerUrls.has(dedupeKey)) return;
    ctx.seenStickerUrls.add(dedupeKey);

    ctx.entries.push({
        comment_id: cid,
        parent_comment_id: normalizeParent(parentCid),
        user: normalizeCommentUser(c),
        sticker: {
            sticker_id: st.sticker_id,
            sticker_url: st.url,
            sticker_format: null,
            format: null,
            is_animated: st.animated_hint,
            width: st.width,
            height: st.height,
            sticker_type: st.sticker_type,
            animated_url: st.animated_url,
            static_url: st.static_url
        },
        comment: {
            comment_type: 'sticker',
            text: typeof c.text === 'string' ? c.text : null,
            create_time: toIsoSec(c.create_time),
            create_time_unix: c.create_time ?? null,
            digg_count: c.digg_count ?? null,
            reply_comment_total: c.reply_comment_total ?? null
        },
        download: {
            file_name: null,
            status: 'pending',
            size_bytes: null,
            error: null
        },
        buffer: null
    });
}

async function scanRootComments(ctx, referer, log) {
    let cursor = 0;
    let hasMore = true;
    let emptyStreak = 0;
    const { maxPages, maxStickers, budgetMs } = ctx.opts;
    const scanCap = maxStickers ? Math.min(maxStickers * 2, 120) : null;

    while (hasMore && (maxPages === null || ctx.root.pages < maxPages)) {
        if (budgetMs && Date.now() - ctx.startedAt > budgetMs) break;
        if (scanCap !== null && ctx.entries.length >= scanCap) break;

        const page = await httpJson(API_COMMENT, { aid: 1988, aweme_id: ctx.videoId, count: COUNT, cursor }, referer, log);
        if (!page) {
            emptyStreak++;
            cursor += COUNT;
            if (emptyStreak >= 3) break;
            continue;
        }
        emptyStreak = 0;
        if (page.status_code === 10204) {
            ctx.root.verification = true;
            break;
        }
        const list = Array.isArray(page.comments) ? page.comments : [];
        for (const c of list) inspectComment(ctx, c, null, 'root');
        ctx.root.pages++;
        const nc = Number(page.cursor);
        cursor = Number.isFinite(nc) && nc > cursor ? nc : cursor + COUNT;
        hasMore = page.has_more === 1 || page.has_more === true;
        ctx.root.cursor = cursor;
        ctx.root.has_more = hasMore;
        if (list.length === 0) {
            emptyStreak++;
            if (emptyStreak >= 3) break;
        }
        await sleep(ctx.opts.requestDelay);
    }
}

async function scrapeTikTokStickers(inputUrl, options = {}) {
    const startedAt = Date.now();
    const opts = Object.assign(
        {
            maxPages: DEFAULT_MAX_PAGES,
            maxStickers: DEFAULT_LIMIT,
            scanReplies: true,
            requestDelay: 220,
            dedupe: true,
            budgetMs: SCAN_BUDGET_MS,
            onProgress: null
        },
        options
    );

    const log = (level, msg) => {
        if (typeof opts.onProgress === 'function') opts.onProgress(level, msg);
    };

    const result = {
        platform: 'TikTok',
        scraper: 'TikTok Sticker Comment Scraper',
        video: { video_url: null, video_id: null, author: null, title: null, thumbnail: null },
        statistics: {
            total_comments_scanned: 0,
            total_stickers_found: 0,
            total_stickers_downloaded: 0,
            total_download_failed: 0
        },
        stickers: [],
        pagination: { has_more: false, cursor: null, pages_scanned: 0, reply_threads: 0, reply_threads_done: 0 },
        scrape: { status: 'completed', timestamp: null, duration_ms: 0, verification: false }
    };

    try {
        const resolved = await resolveTikTokUrl(inputUrl, log);
        result.video.video_url = resolved.canonical;
        result.video.video_id = resolved.videoId;
        result.video.author = resolved.author;

        const info = await fetchVideoInfo(resolved.videoId, log);
        result.video.title = info.title || null;
        if (!result.video.author && info.author) result.video.author = info.author;
        if (info.thumbnail) result.video.thumbnail = info.thumbnail;

        const ctx = createCtx(opts, startedAt);
        ctx.videoId = resolved.videoId;

        await scanRootComments(ctx, resolved.canonical, log);

        const scanCap = opts.maxStickers ? Math.min(opts.maxStickers * 2, 120) : null;
        if (opts.scanReplies && !ctx.root.verification && ctx.threads.length > 0) {
            const limitThreads = Math.min(ctx.threads.length, MAX_REPLY_THREADS);
            for (let i = 0; i < limitThreads; i++) {
                if (opts.budgetMs && Date.now() - startedAt > opts.budgetMs) break;
                if (scanCap !== null && ctx.entries.length >= scanCap) break;
                const t = ctx.threads[i];
                let cursor = 0;
                let hasMore = true;
                let jail = 0;
                let shown = false;
                while (hasMore && jail < 3) {
                    if (opts.budgetMs && Date.now() - startedAt > opts.budgetMs) break;
                    if (scanCap !== null && ctx.entries.length >= scanCap) break;
                    const page = await httpJson(API_REPLY, { aid: 1988, item_id: ctx.videoId, comment_id: t.cid, count: COUNT, cursor }, resolved.canonical, log, 4);
                    if (!page) {
                        jail++;
                        cursor += COUNT;
                        continue;
                    }
                    if (!shown) {
                        shown = true;
                        ctx.replyQueueDone++;
                    }
                    const list = Array.isArray(page.comments) ? page.comments : [];
                    for (const c of list) inspectComment(ctx, c, t.cid, 'reply');
                    const nc = Number(page.cursor);
                    cursor = Number.isFinite(nc) && nc > cursor ? nc : cursor + COUNT;
                    hasMore = page.has_more === 1 || page.has_more === true;
                    if (!list.length) break;
                }
                await sleep(Math.min(opts.requestDelay, 180));
            }
        }

        const entries = ctx.entries;
        const stableCache = new Map();

        for (let i = 0; i < entries.length; i++) {
            const e = entries[i];
            const su = e.sticker.sticker_url;
            if (!su) {
                result.statistics.total_download_failed++;
                continue;
            }
            let buf = null;
            let det = null;
            if (stableCache.has(su)) {
                const cached = stableCache.get(su);
                buf = cached.buf;
                det = cached.det;
            } else {
                buf = await downloadAsset(su, log);
                if (buf && buf.length > 0) {
                    det = classifyBuffer(buf);
                    stableCache.set(su, { buf, det });
                }
            }
            if (!buf) {
                e.download.status = 'failed';
                e.download.error = 'unduh gagal semua percobaan';
                result.statistics.total_download_failed++;
                continue;
            }
            const idx = String(i + 1).padStart(3, '0');
            e.download.file_name = `sticker-${idx}.${det.ext}`;
            e.download.status = 'success';
            e.download.size_bytes = buf.length;
            e.buffer = buf;
            e.sticker.sticker_format = det.format;
            e.sticker.format = det.format;
            e.sticker.is_animated = det.is_animated || e.sticker.is_animated;
            if (det.width) e.sticker.width = det.width;
            if (det.height) e.sticker.height = det.height;
            result.statistics.total_stickers_downloaded++;
            await sleep(100);
        }

        result.stickers = entries;
        result.statistics.total_comments_scanned = ctx.scanned;
        result.statistics.total_stickers_found = entries.length;
        result.pagination = {
            has_more: ctx.root.has_more,
            cursor: ctx.root.cursor > 0 ? ctx.root.cursor : null,
            pages_scanned: ctx.root.pages,
            reply_threads: ctx.threads.length,
            reply_threads_done: ctx.replyQueueDone
        };
        result.scrape.verification = ctx.root.verification;
        result.scrape.status = 'completed';
    } catch (err) {
        result.scrape.status = 'failed';
        result.scrape.error = err?.message || String(err);
    }

    result.scrape.timestamp = nowIso();
    result.scrape.duration_ms = Date.now() - startedAt;
    return result;
}

async function getStickers(inputUrl, options = {}) {
    const startTime = Date.now();
    try {
        const res = await scrapeTikTokStickers(inputUrl, {
            maxPages: options.maxPages || DEFAULT_MAX_PAGES,
            maxStickers: options.limit || options.maxStickers || DEFAULT_LIMIT,
            scanReplies: options.scanReplies !== false && !options.noReplies,
            requestDelay: options.delay || 220
        });
        if (res.scrape?.status === 'failed') {
            return {
                time: `${Date.now() - startTime}ms`,
                status: false,
                error: res.scrape.error || 'Gagal mengekstrak stiker komentar TikTok'
            };
        }
        return {
            time: `${Date.now() - startTime}ms`,
            status: true,
            video: res.video,
            statistics: res.statistics,
            stickers: res.stickers,
            pagination: res.pagination,
            verification: res.scrape.verification
        };
    } catch (err) {
        return {
            time: `${Date.now() - startTime}ms`,
            status: false,
            error: err?.message || String(err)
        };
    }
}

async function toStickerWebp(buf, det) {
    const info = det || classifyBuffer(buf);
    if (info.format === 'unknown') return null;
    const sharp = getSharp();

    if (sharp) {
        try {
            const target = info.is_animated ? LIMIT_ANIM : LIMIT_STATIC;
            let best = null;
            for (const q of info.is_animated ? [80, 60, 45, 30] : [90, 75, 55]) {
                const out = await sharp(buf, { animated: info.is_animated })
                    .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
                    .webp({ quality: q, effort: 3, loop: 0 })
                    .toBuffer();
                if (!best || out.length < best.length) best = out;
                if (out.length <= target) break;
            }
            if (best && best.length <= HARD_BYTES) {
                return { buf: best, animated: isAnimatedWebp(best) };
            }
        } catch (_) {}
    }

    if (info.format === 'webp' && buf.length <= HARD_BYTES) {
        return { buf, animated: info.is_animated };
    }
    return null;
}

function parseUserArgs(rawText) {
    const out = {
        url: null,
        limit: DEFAULT_LIMIT,
        maxPages: DEFAULT_MAX_PAGES,
        noReplies: false,
        filter: 'auto',
        delivery: 'pack'
    };
    const tokens = String(rawText || '').trim().split(/\s+/).filter(Boolean);
    for (const raw of tokens) {
        const low = raw.toLowerCase();
        if (/^--limit=(\d+)$/.test(low)) {
            out.limit = Math.max(1, Math.min(HARD_MAX_LIMIT, Number(low.split('=')[1])));
        } else if (/^--max-pages=(\d+)$/.test(low)) {
            out.maxPages = Math.max(1, Math.min(40, Number(low.split('=')[1])));
        } else if (low === '--no-replies' || low === 'noreply') {
            out.noReplies = true;
        } else if (['anim', 'animasi', 'animated', 'gif'].includes(low)) {
            out.filter = 'anim';
        } else if (['static', 'statis', 'diam', 'png'].includes(low)) {
            out.filter = 'static';
        } else if (['zip', 'arsip', 'file'].includes(low)) {
            out.delivery = 'zip';
        } else if (['single', 'satu', 'send', 'direct'].includes(low)) {
            out.delivery = 'single';
        } else if (['pack', 'paket'].includes(low)) {
            out.delivery = 'pack';
        } else if (/^\d{1,3}$/.test(low)) {
            out.limit = Math.max(1, Math.min(HARD_MAX_LIMIT, Number(low)));
        } else if (/^https?:\/\//i.test(raw) || /tiktok\.com/i.test(raw)) {
            if (!out.url) out.url = raw;
        }
    }
    return out;
}

function buildUsageBox(p, cmd) {
    return [
        '╭──〔 *ᴛɪᴋᴛᴏᴋ ᴄᴏᴍᴍᴇɴᴛ sᴛɪᴄᴋᴇʀ sᴄʀᴀᴘᴇʀ* 〕──╮',
        '│',
        `│ ◦ *Format:* \`${p}${cmd} <url_tiktok> [opsi]\``,
        '│',
        '│ *Opsi Tersedia:*',
        `│ ◦ Jumlah stiker: angka \`1-${HARD_MAX_LIMIT}\` atau \`--limit=20\``,
        '│ ◦ Jenis: `anim` | `static` (default: otomatis)',
        '│ ◦ Kirim: `pack` (default) | `single` | `zip`',
        '│ ◦ Halaman: `--max-pages=10` | `--no-replies`',
        '│',
        '│ *Contoh:*',
        `│ \`${p}${cmd} https://vt.tiktok.com/xxxx\``,
        `│ \`${p}${cmd} https://vt.tiktok.com/xxxx 20 anim\``,
        `│ \`${p}${cmd} https://vt.tiktok.com/xxxx zip --limit=30\``,
        `│ \`${p}${cmd} https://vt.tiktok.com/xxxx single 5\``,
        '╰──────────────────────────────────────────╯'
    ].join('\n');
}

const handler = async (m, { conn, rzx, sock, text, prefix, command, reply, Reply }) => {
    const client = rzx || sock || conn;
    const sendReply = Reply || reply || ((msg) => client.sendMessage(m.chat, { text: String(msg) }, { quoted: m }));
    const p = prefix || '.';
    const cmd = command || 'ttstiker3';
    const parsed = parseUserArgs(text);

    if (!parsed.url) {
        return sendReply(buildUsageBox(p, cmd));
    }

    if (activeChats.has(m.chat)) {
        return sendReply('⏳ Masih ada proses scraping stiker TikTok yang berjalan di chat ini. Tunggu sebentar ya.');
    }

    activeChats.add(m.chat);
    if (client) await client.sendMessage(m.chat, { react: { text: '⏳', key: m.key } }).catch(() => {});

    try {
        const res = await getStickers(parsed.url, {
            limit: parsed.limit,
            maxPages: parsed.maxPages,
            noReplies: parsed.noReplies
        });

        if (!res.status) {
            if (client) await client.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {});
            return sendReply(`❌ *Gagal scraping stiker TikTok*\n> ◦ *Error:* ${res.error}`);
        }

        const downloaded = (res.stickers || []).filter((e) => e.download.status === 'success' && Buffer.isBuffer(e.buffer));
        if (!downloaded.length) {
            if (client) await client.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {});
            const reason = res.verification
                ? 'TikTok meminta verifikasi (rate-limit). Coba lagi beberapa menit lagi.'
                : `Tidak ditemukan stiker di komentar video ini (komentar dipindai: ${res.statistics?.total_comments_scanned || 0}).`;
            return sendReply(`❌ *Stiker Tidak Ditemukan*\n> ◦ ${reason}`);
        }

        const authorLabel = res.video?.author ? `@${res.video.author}` : 'TikTok';
        const titleLine = res.video?.title ? String(res.video.title).slice(0, 70) : '-';

        if (parsed.delivery === 'zip') {
            const slice = downloaded.slice(0, parsed.limit);
            const zip = new JSZip();
            const metaEntries = slice.map((e) => {
                zip.file(`stickers/${e.download.file_name}`, e.buffer);
                return {
                    comment_id: e.comment_id,
                    parent_comment_id: e.parent_comment_id,
                    user: e.user,
                    sticker: e.sticker,
                    comment: e.comment,
                    file_name: e.download.file_name,
                    size_bytes: e.download.size_bytes
                };
            });
            zip.file(
                'result.json',
                JSON.stringify(
                    {
                        video: res.video,
                        statistics: res.statistics,
                        pagination: res.pagination,
                        stickers: metaEntries
                    },
                    null,
                    2
                )
            );
            const zipBuf = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 6 } });
            const zipName = `tiktok-stickers-${res.video?.video_id || Date.now()}.zip`;
            await client.sendMessage(
                m.chat,
                {
                    document: zipBuf,
                    mimetype: 'application/zip',
                    fileName: zipName,
                    caption: [
                        '╭──〔 *ᴛɪᴋᴛᴏᴋ sᴛɪᴄᴋᴇʀ ᴢɪᴘ* 〕──╮',
                        `│ ◦ *Author:* ${authorLabel}`,
                        `│ ◦ *Judul:* ${titleLine}`,
                        `│ ◦ *Komentar Dipindai:* ${res.statistics.total_comments_scanned}`,
                        `│ ◦ *Stiker Dalam ZIP:* ${slice.length}`,
                        `│ ◦ *Waktu:* ${res.time}`,
                        '╰────────────────────────────╯'
                    ].join('\n')
                },
                { quoted: m }
            );
            await client.sendMessage(m.chat, { react: { text: '✅', key: m.key } }).catch(() => {});
            return;
        }

        const converted = [];
        for (const e of downloaded) {
            const det = classifyBuffer(e.buffer);
            const conv = await toStickerWebp(e.buffer, det);
            if (conv) converted.push(conv);
        }

        if (!converted.length) {
            if (client) await client.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {});
            return sendReply('❌ Stiker ditemukan, namun gagal dikonversi ke format WebP WhatsApp.');
        }

        const anim = converted.filter((x) => x.animated);
        const stat = converted.filter((x) => !x.animated);

        if (parsed.delivery === 'single') {
            let pool = converted;
            if (parsed.filter === 'anim') pool = anim;
            else if (parsed.filter === 'static') pool = stat;
            if (!pool.length) {
                if (client) await client.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {});
                return sendReply(`❌ Tidak ada stiker ${parsed.filter === 'anim' ? 'animasi' : 'statis'} (ketemu ${anim.length} animasi, ${stat.length} statis).`);
            }
            const sendList = pool.slice(0, Math.min(parsed.limit, HARD_MAX_SINGLE));
            for (const item of sendList) {
                await client.sendMessage(m.chat, { sticker: item.buf }, { quoted: m });
                await sleep(350);
            }
            await client.sendMessage(m.chat, { react: { text: '✅', key: m.key } }).catch(() => {});
            return sendReply(
                [
                    '╭──〔 *ᴛɪᴋᴛᴏᴋ sᴛɪᴄᴋᴇʀ ᴋᴏᴍᴇɴᴛᴀʀ* 〕──╮',
                    `│ ◦ *Author:* ${authorLabel}`,
                    `│ ◦ *Terkirim:* ${sendList.length} stiker`,
                    `│ ◦ *Total Ketemu:* ${anim.length} animasi • ${stat.length} statis`,
                    `│ ◦ *Komentar Dipindai:* ${res.statistics.total_comments_scanned}`,
                    `│ ◦ *Waktu:* ${res.time}`,
                    '╰──────────────────────────────────╯'
                ].join('\n')
            );
        }

        let chosen;
        if (parsed.filter === 'anim') chosen = anim;
        else if (parsed.filter === 'static') chosen = stat;
        else chosen = anim.length >= stat.length ? anim : stat;

        if (!chosen.length) {
            if (client) await client.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {});
            return sendReply(`❌ Tidak ada stiker ${parsed.filter === 'anim' ? 'animasi' : 'statis'} (ketemu ${anim.length} animasi, ${stat.length} statis).`);
        }

        const isAnim = chosen === anim;
        const finalItems = chosen.slice(0, parsed.limit);
        const skipped = isAnim ? stat.length : anim.length;

        const packName = `Stiker ${authorLabel}`.slice(0, 40);
        const packPublisher = String(global.botname || global.namebot || 'Haimiya AI').slice(0, 40);
        const packDesc = `TikTok Comment Stickers • ${res.video?.video_url || ''}`.slice(0, 120);

        try {
            await client.sendMessage(
                m.chat,
                {
                    cover: finalItems[0].buf,
                    name: packName,
                    publisher: packPublisher,
                    description: packDesc,
                    stickers: finalItems.map((x) => ({
                        data: x.buf,
                        emojis: ['🔥', '😂'],
                        accessibilityLabel: ''
                    }))
                },
                { quoted: m }
            );
        } catch (packErr) {
            console.warn('[TTSTIKER3 PACK FALLBACK]', packErr?.message || packErr);
            for (const item of finalItems.slice(0, 10)) {
                await client.sendMessage(m.chat, { sticker: item.buf }, { quoted: m });
                await sleep(350);
            }
        }

        await client.sendMessage(m.chat, { react: { text: '✅', key: m.key } }).catch(() => {});

        const infoLines = [
            '╭──〔 *ᴛɪᴋᴛᴏᴋ sᴛɪᴄᴋᴇʀ ᴘᴀᴄᴋ* 〕──╮',
            `│ ◦ *Author:* ${authorLabel}`,
            `│ ◦ *Judul:* ${titleLine}`,
            `│ ◦ *Isi Pack:* ${finalItems.length} stiker ${isAnim ? 'animasi' : 'statis'}`,
            `│ ◦ *Komentar Dipindai:* ${res.statistics.total_comments_scanned} (${res.pagination.pages_scanned} hal)`,
            `│ ◦ *Waktu:* ${res.time}`
        ];
        if (skipped > 0 && parsed.filter === 'auto') {
            infoLines.push(`│ ◦ *Info:* ${skipped} stiker ${isAnim ? 'statis' : 'animasi'} lain tersedia via opsi \`${isAnim ? 'static' : 'anim'}\``);
        }
        infoLines.push('╰────────────────────────────────╯');
        return sendReply(infoLines.join('\n'));
    } catch (err) {
        console.error('[TTSTIKER3 ERROR]', err?.message || err);
        if (client) await client.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {});
        return sendReply(`❌ *Gagal memproses stiker TikTok*\n> ◦ ${err?.message || err}`);
    } finally {
        activeChats.delete(m.chat);
    }
};

handler.command = ['ttstiker3', 'ttsticker3', 'tiktoksticker', 'stikerkomen', 'ttkomenstiker'];
handler.help = ['ttstiker3 <url_tiktok> [jumlah] [anim|static|single|zip]'];
handler.tags = ['download', 'sticker'];

export {
    getStickers,
    scrapeTikTokStickers,
    resolveTikTokUrl,
    fetchVideoInfo,
    extractStickerFromComment
};

export default handler;
