// HD foto & video - dipindah dari Haimiya MD (plugins/tools/swhd.js).
// Foto : AI upscale lewat iLoveIMG (tidak resmi); kalau gagal, upscale lokal dengan sharp.
// Video: diproses lokal dengan ffmpeg.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import fs from 'fs'
import sharp from 'sharp'
import _m4 from 'child_process'
const { execFile } = _m4
import _m5 from 'util'
const { promisify } = _m5
import _m6 from '../hm/ffm.js'
const { resolveBin } = _m6
const execFileAsync = promisify(execFile)

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const MAX_IMAGE_DIM = 3840;
const MIN_IMAGE_LONG_SIDE = 2560;
const MAX_VIDEO_BYTES = 58 * 1024 * 1024;
const TARGET_VIDEO_BYTES = 50 * 1024 * 1024;

const evenDim = (n) => Math.max(2, Math.round(n / 2) * 2);

const formatBytes = (bytes) => {
    if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${bytes} B`;
};

async function tryAiUpscaleImage(buffer, multiplier = 4) {
    const scale = multiplier === 4 ? 4 : 2;
    let uploadBuffer = buffer;
    let contentType = 'image/jpeg';
    let safeFilename = `swhd_${Date.now()}.jpg`;

    try {
        const meta = await sharp(buffer, { failOn: 'none' }).rotate().metadata();
        if (meta.format === 'png') {
            contentType = 'image/png';
            safeFilename = `swhd_${Date.now()}.png`;
            uploadBuffer = await sharp(buffer, { failOn: 'none' }).rotate().png().toBuffer();
        } else {
            uploadBuffer = await sharp(buffer, { failOn: 'none' }).rotate().jpeg({ quality: 95 }).toBuffer();
        }
    } catch (_) {
        return null;
    }

    const axios = require('axios');
    const FormData = require('form-data');
    let token = null;
    for (const pageUrl of [
        'https://www.iloveimg.com/upscale-image',
        'https://www.iloveimg.com/id/tingkatkan-gambar'
    ]) {
        try {
            const pageRes = await axios.get(pageUrl, {
                headers: { 'User-Agent': UA, 'Accept-Language': 'id-ID,id;q=0.9,en;q=0.8' },
                timeout: 15000,
                validateStatus: () => true
            });
            const html = typeof pageRes.data === 'string' ? pageRes.data : '';
            const configMatch = html.match(/var ilovepdfConfig = ({[\s\S]*?});/);
            if (configMatch) {
                const cfg = JSON.parse(configMatch[1]);
                if (cfg?.token) {
                    token = cfg.token;
                    break;
                }
            }
            const tokenMatch =
                html.match(/"token"\s*:\s*"([^"]+)"/) ||
                html.match(/token['"]?\s*[:=]\s*['"]([A-Za-z0-9._-]{20,})['"]/);
            if (tokenMatch) {
                token = tokenMatch[1];
                break;
            }
        } catch (_) {}
    }
    if (!token) return null;

    try {
        const startRes = await axios.get('https://api.iloveimg.com/v1/start/upscaleimage', {
            headers: {
                Authorization: `Bearer ${token}`,
                Origin: 'https://www.iloveimg.com',
                Referer: 'https://www.iloveimg.com/',
                'User-Agent': UA
            },
            timeout: 15000
        });
        const server = startRes.data?.server;
        const taskId = startRes.data?.task;
        if (!server || !taskId) return null;

        const serverHost = server.includes('.') ? server : `${server}.iloveimg.com`;
        const baseHeaders = {
            Authorization: `Bearer ${token}`,
            Origin: 'https://www.iloveimg.com',
            Referer: 'https://www.iloveimg.com/',
            'User-Agent': UA
        };

        const uploadForm = new FormData();
        uploadForm.append('task', taskId);
        uploadForm.append('file', uploadBuffer, { filename: safeFilename, contentType });

        const uploadRes = await axios.post(`https://${serverHost}/v1/upload`, uploadForm, {
            headers: { ...baseHeaders, ...uploadForm.getHeaders() },
            timeout: 45000,
            maxContentLength: 50 * 1024 * 1024,
            maxBodyLength: 50 * 1024 * 1024
        });
        const serverFilename = uploadRes.data?.server_filename;
        if (!serverFilename) return null;

        const processRes = await axios.post(
            `https://${serverHost}/v1/process`,
            {
                task: taskId,
                tool: 'upscaleimage',
                multiplier: scale,
                files: [{ server_filename: serverFilename, filename: safeFilename }]
            },
            {
                headers: { ...baseHeaders, 'Content-Type': 'application/json' },
                timeout: 90000
            }
        );
        if (processRes.data?.status !== 'TaskSuccess') return null;

        const downloadRes = await axios.get(`https://${serverHost}/v1/download/${taskId}`, {
            responseType: 'arraybuffer',
            headers: baseHeaders,
            timeout: 90000,
            maxContentLength: 100 * 1024 * 1024
        });
        const outBuf = Buffer.from(downloadRes.data);
        if (outBuf.length < 100) return null;

        if (
            (outBuf[0] === 0xff && outBuf[1] === 0xd8) ||
            outBuf.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' ||
            outBuf.subarray(0, 4).toString('utf8') === 'RIFF'
        ) {
            return outBuf;
        }

        const zip = await require('jszip').loadAsync(outBuf);
        const imageEntry = Object.values(zip.files).find(
            (f) => !f.dir && /\.(jpe?g|png|webp)$/i.test(f.name)
        );
        if (!imageEntry) return null;
        return await imageEntry.async('nodebuffer');
    } catch (_) {
        return null;
    }
}

async function encodeHighQualityJpeg(pipeline, maxBytes = 12 * 1024 * 1024) {
    for (const quality of [96, 92, 88]) {
        const buf = await pipeline
            .clone()
            .jpeg({ quality, chromaSubsampling: '4:4:4', mozjpeg: true })
            .toBuffer();
        if (buf.length <= maxBytes || quality === 88) {
            return buf;
        }
    }
}

async function enhanceImageHd(inputBuffer) {
    const orientedBuffer = await sharp(inputBuffer, { failOn: 'none' }).rotate().toBuffer();
    const origMeta = await sharp(orientedBuffer).metadata();
    const origWidth = origMeta.width || 0;
    const origHeight = origMeta.height || 0;
    const origLong = Math.max(origWidth, origHeight);

    let workingBuffer = orientedBuffer;
    let engine = 'Sharp Lanczos3 HD';

    if (origLong > 0 && origLong < MIN_IMAGE_LONG_SIDE) {
        const aiScale = origLong <= 1080 ? 4 : 2;
        const aiResult = await tryAiUpscaleImage(orientedBuffer, aiScale);
        if (aiResult) {
            workingBuffer = aiResult;
            engine = `AI Super-Res ${aiScale}x`;
        }
    }

    const curMeta = await sharp(workingBuffer, { failOn: 'none' }).rotate().metadata();
    let curW = curMeta.width || origWidth;
    let curH = curMeta.height || origHeight;
    let pipeline = sharp(workingBuffer, { failOn: 'none' }).rotate();

    const curLong = Math.max(curW, curH);
    if (curLong > MAX_IMAGE_DIM) {
        const ratio = MAX_IMAGE_DIM / curLong;
        curW = Math.round(curW * ratio);
        curH = Math.round(curH * ratio);
        pipeline = pipeline.resize(curW, curH, { kernel: sharp.kernel.lanczos3, fit: 'inside' });
    } else if (curLong > 0 && curLong < MIN_IMAGE_LONG_SIDE) {
        const factor = Math.min(4, MIN_IMAGE_LONG_SIDE / curLong);
        curW = Math.min(MAX_IMAGE_DIM, Math.round(curW * factor));
        curH = Math.min(MAX_IMAGE_DIM, Math.round(curH * factor));
        pipeline = pipeline.resize(curW, curH, { kernel: sharp.kernel.lanczos3, fit: 'fill' });
    }

    pipeline = pipeline.sharpen({ sigma: 0.9, m1: 0.7, m2: 1.5 });
    const outBuffer = await encodeHighQualityJpeg(pipeline);
    const outMeta = await sharp(outBuffer).metadata();

    return {
        buffer: outBuffer,
        width: outMeta.width || curW,
        height: outMeta.height || curH,
        origWidth,
        origHeight,
        engine
    };
}

function parseFrameRate(rateStr) {
    if (!rateStr || typeof rateStr !== 'string') return 30;
    const [num, den] = rateStr.split('/').map(Number);
    if (!num || !den) return 30;
    const fps = num / den;
    return Number.isFinite(fps) && fps > 0 ? fps : 30;
}

function extractRotation(videoStream) {
    const tagRot = Number(videoStream?.tags?.rotate || 0);
    if (tagRot) return tagRot;
    const sideData = Array.isArray(videoStream?.side_data_list) ? videoStream.side_data_list : [];
    for (const item of sideData) {
        if (typeof item?.rotation === 'number') return item.rotation;
    }
    return 0;
}

async function probeVideo(filePath) {
    const { stdout } = await execFileAsync(
        resolveBin('ffprobe'),
        ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', filePath],
        { maxBuffer: 10 * 1024 * 1024 }
    );
    const data = JSON.parse(stdout || '{}');
    const streams = Array.isArray(data.streams) ? data.streams : [];
    const vStream = streams.find((s) => s.codec_type === 'video');
    if (!vStream) throw new Error('Stream video tidak ditemukan');

    const aStream = streams.find((s) => s.codec_type === 'audio');
    const rawW = Number(vStream.width || 0);
    const rawH = Number(vStream.height || 0);
    const rot = Math.abs(extractRotation(vStream)) % 180;
    const dispW = rot === 90 ? rawH : rawW;
    const dispH = rot === 90 ? rawW : rawH;
    const duration = Number(data.format?.duration || vStream.duration || 0);

    return {
        width: dispW,
        height: dispH,
        codec: String(vStream.codec_name || '').toLowerCase(),
        pixFmt: String(vStream.pix_fmt || '').toLowerCase(),
        fps: parseFrameRate(vStream.avg_frame_rate || vStream.r_frame_rate),
        duration,
        hasAudio: Boolean(aStream),
        audioCodec: String(aStream?.codec_name || '').toLowerCase()
    };
}

function computeTargetVideoDims(width, height) {
    const shortSide = Math.min(width, height);
    const longSide = Math.max(width, height);

    if (shortSide < 1080) {
        let factor = 1080 / shortSide;
        if (Math.round(longSide * factor) > 2560) {
            factor = 2560 / longSide;
        }
        return {
            targetW: evenDim(width * factor),
            targetH: evenDim(height * factor),
            upscaled: true
        };
    }

    if (longSide > 3840 || shortSide > 2160) {
        const factor = Math.min(3840 / longSide, 2160 / shortSide);
        return {
            targetW: evenDim(width * factor),
            targetH: evenDim(height * factor),
            upscaled: false
        };
    }

    return {
        targetW: evenDim(width),
        targetH: evenDim(height),
        upscaled: false
    };
}

async function runFfmpegEncode({ tempIn, tempOut, targetW, targetH, upscaled, info, crf = 17, maxBitrateK = 14000 }) {
    const filters = [];
    if (upscaled || targetW !== info.width || targetH !== info.height) {
        filters.push(`scale=${targetW}:${targetH}:flags=lanczos+accurate_rnd+full_chroma_int`);
        if (upscaled) {
            filters.push('unsharp=5:5:0.75:3:3:0.35');
        }
    }
    if (info.fps > 60) {
        filters.push('fps=60');
    }

    const args = ['-y', '-loglevel', 'error', '-i', tempIn];
    if (filters.length) {
        args.push('-vf', filters.join(','));
    }

    const preset = Math.max(targetW, targetH) > 1920 ? 'faster' : 'medium';
    args.push(
        '-c:v', 'libx264',
        '-profile:v', 'high',
        '-pix_fmt', 'yuv420p',
        '-preset', preset,
        '-crf', String(crf),
        '-maxrate', `${maxBitrateK}k`,
        '-bufsize', `${maxBitrateK * 2}k`,
        '-movflags', '+faststart'
    );

    if (info.hasAudio) {
        if (info.audioCodec === 'aac') {
            args.push('-c:a', 'copy');
        } else {
            args.push('-c:a', 'aac', '-b:a', '192k', '-ar', '48000');
        }
    }

    args.push(tempOut);
    await execFileAsync(resolveBin('ffmpeg'), args, { maxBuffer: 20 * 1024 * 1024, timeout: 180000 });
}

async function enhanceVideoHd(tempIn, tempOut) {
    const info = await probeVideo(tempIn);
    const inputSize = fs.statSync(tempIn).size;
    const { targetW, targetH, upscaled } = computeTargetVideoDims(info.width, info.height);

    const canCopyStream =
        !upscaled &&
        targetW === info.width &&
        targetH === info.height &&
        info.codec === 'h264' &&
        info.pixFmt === 'yuv420p' &&
        (!info.hasAudio || info.audioCodec === 'aac') &&
        info.fps <= 60 &&
        inputSize <= MAX_VIDEO_BYTES;

    let mode = 'HD Transcode';
    if (canCopyStream) {
        const copyArgs = [
            '-y', '-loglevel', 'error', '-i', tempIn,
            '-c', 'copy',
            '-movflags', '+faststart',
            tempOut
        ];
        await execFileAsync(resolveBin('ffmpeg'), copyArgs, { maxBuffer: 20 * 1024 * 1024, timeout: 60000 });
        mode = 'Original Lossless HD';
    } else {
        mode = upscaled ? 'Upscale Full HD + Sharpen' : 'HD H.264 High Profile';
        await runFfmpegEncode({ tempIn, tempOut, targetW, targetH, upscaled, info, crf: 17, maxBitrateK: 14000 });
    }

    let outSize = fs.statSync(tempOut).size;
    if (outSize > MAX_VIDEO_BYTES) {
        const dur = Math.max(info.duration || 10, 1);
        const totalKbps = Math.floor((TARGET_VIDEO_BYTES * 8) / 1000 / dur);
        const videoMaxK = Math.max(1500, totalKbps - (info.hasAudio ? 192 : 0));
        await runFfmpegEncode({
            tempIn,
            tempOut,
            targetW,
            targetH,
            upscaled,
            info,
            crf: 21,
            maxBitrateK: videoMaxK
        });
        outSize = fs.statSync(tempOut).size;
        mode += ' (Size Optimized)';
    }

    const outInfo = await probeVideo(tempOut);
    return {
        width: outInfo.width || targetW,
        height: outInfo.height || targetH,
        duration: outInfo.duration || info.duration,
        origWidth: info.width,
        origHeight: info.height,
        size: outSize,
        mode
    };
}

const _exports = { enhanceImageHd, enhanceVideoHd, formatBytes }

export default _exports
export { _exports as 'module.exports' }
