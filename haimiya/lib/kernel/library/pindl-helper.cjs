const axios = require('axios');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

function getFfmpegBinary() {
    let systemFfmpeg = null;
    try {
        const whichOut = execSync('which ffmpeg 2>/dev/null').toString().trim();
        if (whichOut && fs.existsSync(whichOut)) systemFfmpeg = whichOut;
    } catch (_) {}

    if (systemFfmpeg) return systemFfmpeg;

    try {
        const staticFf = require('ffmpeg-static');
        if (staticFf && fs.existsSync(staticFf)) return staticFf;
    } catch (_) {}

    try {
        const instFf = require('@ffmpeg-installer/ffmpeg').path;
        if (instFf && fs.existsSync(instFf)) return instFf;
    } catch (_) {}

    return 'ffmpeg';
}

function getFfprobeBinary() {
    let systemFfprobe = null;
    try {
        const whichOut = execSync('which ffprobe 2>/dev/null').toString().trim();
        if (whichOut && fs.existsSync(whichOut)) systemFfprobe = whichOut;
    } catch (_) {}

    if (systemFfprobe) return systemFfprobe;
    return 'ffprobe';
}

async function resolvePinterestUrl(rawUrl) {
    if (!rawUrl) return null;
    let target = rawUrl.trim();
    if (!/^https?:\/\//i.test(target)) target = 'https://' + target;

    try {
        const res = await axios.get(target, {
            maxRedirects: 10,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            },
            timeout: 15000
        });
        const finalUrl = res.request?.res?.responseUrl || res.request?._currentUrl || res.config?.url || target;
        return finalUrl;
    } catch (_) {
        return target;
    }
}

async function scrapeSnappin(targetUrl) {
    try {
        const cheerio = require('cheerio');
        const { headers, data } = await axios.get('https://snappin.app/', {
            headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
            timeout: 15000
        });
        const cookies = (headers['set-cookie'] || []).map(c => c.split(';')[0]).join('; ');
        const $ = cheerio.load(data);
        const csrfToken = $('meta[name="csrf-token"]').attr('content');

        const postRes = await axios.post('https://snappin.app/', { url: targetUrl }, {
            headers: {
                'Content-Type': 'application/json',
                'x-csrf-token': csrfToken,
                Cookie: cookies,
                Referer: 'https://snappin.app',
                Origin: 'https://snappin.app',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            },
            timeout: 20000
        });

        const $2 = cheerio.load(postRes.data);
        const links = $2('a.button.is-success').map((_, el) => $2(el).attr('href')).get();
        let videoUrl = null;
        let imageUrl = null;
        for (const link of links) {
            const fullLink = link.startsWith('http') ? link : 'https://snappin.app' + link;
            if (!videoUrl && (fullLink.includes('download-file') || fullLink.includes('.mp4') || fullLink.includes('video'))) {
                videoUrl = fullLink;
            } else if (!imageUrl && (fullLink.includes('download-image') || fullLink.includes('.jpg') || fullLink.includes('.png') || fullLink.includes('image'))) {
                imageUrl = fullLink;
            }
        }
        return { videoUrl, imageUrl };
    } catch (_) {
        return { videoUrl: null, imageUrl: null };
    }
}

async function downloadPinterestMedia(inputUrl) {
    if (!inputUrl) throw new Error('URL Pinterest tidak boleh kosong');

    const canonicalUrl = await resolvePinterestUrl(inputUrl);
    const encodedUrl = encodeURIComponent(canonicalUrl);

    let videoUrl = null;
    let imageUrl = null;
    let pinTitle = null;

    try {
        const btcUrl = `${global.btc || 'https://api.botcahx.eu.org'}/api/download/pinterest?apikey=${global.apibotcahx || 'diezy-botcahx404'}&url=${encodedUrl}`;
        const btcRes = await axios.get(btcUrl, { timeout: 25000 });
        const b = btcRes.data?.result?.data || btcRes.data?.result || (btcRes.data?.status !== false ? btcRes.data : null);
        if (b && typeof b === 'object') {
            const v = b.video || b.video_url || (Array.isArray(b.videos) && b.videos[0]?.url);
            const i = b.image || b.image_url || b.thumbnail || (Array.isArray(b.images) && b.images[0]?.url);
            if (v) videoUrl = v;
            if (i) imageUrl = i;
            if (b.pin_title || (b.title && b.title !== 'Pinterest Downloader') || b.description) {
                pinTitle = b.pin_title || (b.title && b.title !== 'Pinterest Downloader' ? b.title : null) || b.description;
            }
        }
    } catch (_) {}

    if (!videoUrl) {
        try {
            const snap = await scrapeSnappin(canonicalUrl);
            if (snap.videoUrl) videoUrl = snap.videoUrl;
            if (snap.imageUrl && !imageUrl) imageUrl = snap.imageUrl;
        } catch (_) {}
    }

    if (!videoUrl && !imageUrl) {
        try {
            const alipRes = await axios.get(`${global.apialip}/download/pinterest?apikey=${global.apikeyalip}&url=${encodedUrl}`, { timeout: 25000 });
            const a = alipRes.data?.result?.data || alipRes.data?.result || alipRes.data;
            if (a && typeof a === 'object') {
                if (a.video || a.video_url) videoUrl = a.video || a.video_url;
                if (a.image || a.image_url || a.thumb) imageUrl = a.image || a.image_url || a.thumb;
                if (a.title) pinTitle = a.title;
            }
        } catch (_) {}
    }

    if (!videoUrl && !imageUrl) {
        try {
            const btch = require('btch-downloader');
            const bRes = await btch.pinterest(canonicalUrl);
            const r = bRes.result?.result || bRes.result;
            if (r) {
                if (r.video_url || r.video) videoUrl = r.video_url || r.video;
                if (r.image || r.images?.orig?.url) imageUrl = r.image || r.images?.orig?.url;
                if (r.title || r.description) pinTitle = r.title || r.description;
            }
        } catch (_) {}
    }

    if (!videoUrl && !imageUrl) {
        try {
            const scraperMod = await import('../lib/services/scraper.js');
            const scrapeFn = scraperMod.scrapePinterest || scraperMod.default?.scrapePinterest;
            if (typeof scrapeFn === 'function') {
                const scRes = await scrapeFn(canonicalUrl);
                if (scRes) {
                    if (scRes.video) videoUrl = scRes.video;
                    if (scRes.image) imageUrl = scRes.image;
                    if (Array.isArray(scRes.media)) {
                        const vidItem = scRes.media.find(m => m?.type === 'video' && m?.url);
                        const imgItem = scRes.media.find(m => m?.type === 'image' && m?.url);
                        if (!videoUrl && vidItem) videoUrl = vidItem.url;
                        if (!imageUrl && imgItem) imageUrl = imgItem.url;
                    }
                    if (scRes.title) pinTitle = scRes.title;
                }
            }
        } catch (_) {}
    }

    if (!videoUrl && !imageUrl) {
        try {
            const cheerio = require('cheerio');
            const pRes = await axios.get(canonicalUrl, {
                maxRedirects: 5,
                headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
                timeout: 15000
            });
            const $p = cheerio.load(pRes.data);
            const ogVid = $p('meta[property="og:video"]').attr('content') || $p('meta[name="og:video"]').attr('content');
            const ogImg = $p('meta[property="og:image"]').attr('content');
            if (ogVid) videoUrl = ogVid;
            if (ogImg) imageUrl = ogImg;
        } catch (_) {}
    }

    if (!videoUrl && !imageUrl) {
        throw new Error('Media Pinterest tidak ditemukan atau link tidak dapat diakses.');
    }

    const ffmpegBin = getFfmpegBinary();
    const ffprobeBin = getFfprobeBinary();

    if (videoUrl) {
        const tmpDir = path.join(__dirname, '../../tmp');
        if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });

        const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        const tempV = path.join(tmpDir, `pv_${id}.tmp`);
        const tempA = path.join(tmpDir, `pa_${id}.tmp`);
        const tempOut = path.join(tmpDir, `pout_${id}.mp4`);

        let videoBuffer = null;

        try {
            const vRes = await axios.get(videoUrl, {
                responseType: 'arraybuffer',
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
                },
                timeout: 45000
            });
            fs.writeFileSync(tempV, vRes.data);

            let audioDownloaded = false;

            if (videoUrl.includes('.cmfv')) {
                const audioUrl = videoUrl.replace(/_[0-9]+w\.cmfv$/i, '_audio.cmfa').replace(/\.cmfv$/i, '_audio.cmfa');
                try {
                    const aRes = await axios.get(audioUrl, {
                        responseType: 'arraybuffer',
                        headers: { 'User-Agent': 'Mozilla/5.0' },
                        timeout: 25000
                    });
                    if (aRes.data && aRes.data.length > 500) {
                        fs.writeFileSync(tempA, aRes.data);
                        audioDownloaded = true;
                    }
                } catch (_) {}
            }

            if (!audioDownloaded && !videoUrl.includes('snappin.app')) {
                try {
                    let hasExistingAudio = false;
                    try {
                        const probeOut = execSync(`"${ffprobeBin}" -loglevel error -select_streams a -show_entries stream=codec_name -of default=noprint_wrappers=1:nokey=1 "${tempV}" 2>&1`).toString().trim();
                        if (probeOut && probeOut.length > 0) hasExistingAudio = true;
                    } catch (_) {}

                    if (!hasExistingAudio) {
                        const snap = await scrapeSnappin(canonicalUrl);
                        if (snap.videoUrl) {
                            const snapRes = await axios.get(snap.videoUrl, {
                                responseType: 'arraybuffer',
                                headers: { 'User-Agent': 'Mozilla/5.0' },
                                timeout: 35000
                            });
                            if (snapRes.data && snapRes.data.length > 1000) {
                                fs.writeFileSync(tempA, snapRes.data);
                                audioDownloaded = true;
                            }
                        }
                    }
                } catch (_) {}
            }

            if (audioDownloaded && fs.existsSync(tempA)) {
                execSync(`"${ffmpegBin}" -hide_banner -loglevel error -y -i "${tempV}" -i "${tempA}" -c:v copy -c:a aac -b:a 128k -ar 44100 -ac 2 -movflags +faststart "${tempOut}"`, { timeout: 35000 });
            } else {
                let hasAudio = false;
                try {
                    const probeOut = execSync(`"${ffprobeBin}" -loglevel error -select_streams a -show_entries stream=codec_name -of default=noprint_wrappers=1:nokey=1 "${tempV}" 2>&1`).toString().trim();
                    if (probeOut && probeOut.length > 0) hasAudio = true;
                } catch (_) {}

                if (hasAudio) {
                    execSync(`"${ffmpegBin}" -hide_banner -loglevel error -y -i "${tempV}" -c:v copy -c:a aac -b:a 128k -ar 44100 -ac 2 -movflags +faststart "${tempOut}"`, { timeout: 35000 });
                } else {
                    execSync(`"${ffmpegBin}" -hide_banner -loglevel error -y -i "${tempV}" -c copy -movflags +faststart "${tempOut}"`, { timeout: 30000 });
                }
            }

            if (fs.existsSync(tempOut) && fs.statSync(tempOut).size > 1000) {
                videoBuffer = fs.readFileSync(tempOut);
            } else {
                videoBuffer = fs.readFileSync(tempV);
            }
        } finally {
            try { if (fs.existsSync(tempV)) fs.unlinkSync(tempV); } catch (_) {}
            try { if (fs.existsSync(tempA)) fs.unlinkSync(tempA); } catch (_) {}
            try { if (fs.existsSync(tempOut)) fs.unlinkSync(tempOut); } catch (_) {}
        }

        return {
            type: 'video',
            buffer: videoBuffer,
            url: videoUrl,
            title: pinTitle || 'Pinterest Video'
        };
    } else if (imageUrl) {
        let imgBuffer = null;
        try {
            const iRes = await axios.get(imageUrl, {
                responseType: 'arraybuffer',
                headers: { 'User-Agent': 'Mozilla/5.0' },
                timeout: 30000
            });
            if (iRes.data) imgBuffer = Buffer.from(iRes.data);
        } catch (_) {}

        return {
            type: 'image',
            buffer: imgBuffer,
            url: imageUrl,
            title: pinTitle || 'Pinterest Foto'
        };
    }
}

module.exports = {
    downloadPinterestMedia,
    resolvePinterestUrl,
    scrapeSnappin,
    getFfmpegBinary,
    getFfprobeBinary
};
