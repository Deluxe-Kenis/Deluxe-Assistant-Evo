// Stiker bersuara untuk .bratlirik — diport dari Haimiya AI MD
// plugin by unocabuel — dilarang hapus credit ini, hargai pembuatnya
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)

import fs from 'fs/promises'
import fsSync from 'fs'
import crypto from 'crypto'
import path from 'path'
import os from 'os'
import _m8 from 'crypto'
const { randomBytes } = _m8
import _m9 from 'child_process'
const { execFile } = _m9
const execFileAsync = require('util').promisify(execFile)
const { resolveBin } = require('./hm/ffm')

const MAX_SMUSIK_SECONDS = 60

// EXIF ditulis langsung (sama seperti .brat), tanpa node-webpmux
function addExif(webp, pack, author) {
  if (webp.toString('ascii', 12, 16) !== 'VP8X') return webp
  const json = Buffer.from(JSON.stringify({ 'sticker-pack-id': 'brat', 'sticker-pack-name': pack, 'sticker-pack-publisher': author }))
  const head = Buffer.from([0x49, 0x49, 0x2a, 0, 8, 0, 0, 0, 1, 0, 0x41, 0x57, 7, 0, 0, 0, 0, 0, 22, 0, 0, 0])
  head.writeUInt32LE(json.length, 14)
  const exif = Buffer.concat([head, json])
  const chunk = Buffer.alloc(8)
  chunk.write('EXIF')
  chunk.writeUInt32LE(exif.length, 4)
  const out = Buffer.concat([webp, chunk, exif, Buffer.alloc(exif.length % 2)])
  out[20] |= 0x08
  out.writeUInt32LE(out.length - 8, 4)
  return out
}

async function probeMediaInfo(filePath) {
    let duration = 0;
    let hasAudio = false;
    let hasVideo = false;
    try {
        const { stdout } = await execFileAsync(resolveBin('ffprobe'), [
            '-v', 'error',
            '-show_entries', 'format=duration:stream=codec_type',
            '-of', 'json',
            filePath
        ], { timeout: 15000 });
        const parsed = JSON.parse(stdout || '{}');
        const dur = parseFloat(parsed?.format?.duration);
        if (!Number.isNaN(dur) && dur > 0) duration = dur;
        const streams = Array.isArray(parsed?.streams) ? parsed.streams : [];
        hasAudio = streams.some(s => s.codec_type === 'audio');
        hasVideo = streams.some(s => s.codec_type === 'video');
    } catch (_) {}
    return { duration, hasAudio, hasVideo };
}

async function convertVideoToAnimatedStickerWebp(videoPath, targetDuration = 15, { packname = '', author = '' } = {}) {
    const dur = Math.min(Math.max(Number(targetDuration) || 15, 1), MAX_SMUSIK_SECONDS);
    const outWebp = path.join(os.tmpdir(), `smusik_vid_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.webp`);

    let fps = 14;
    let scale = 288;
    let quality = 40;
    if (dur > 45) {
        fps = 6; scale = 192; quality = 20;
    } else if (dur > 30) {
        fps = 7; scale = 208; quality = 24;
    } else if (dur > 20) {
        fps = 9; scale = 224; quality = 28;
    } else if (dur > 14) {
        fps = 10; scale = 240; quality = 32;
    } else if (dur > 9) {
        fps = 11; scale = 256; quality = 35;
    } else if (dur > 5) {
        fps = 12; scale = 272; quality = 38;
    }

    const encodeWebp = async (fpsVal, scaleVal, qVal) => {
        const sVal = Math.floor(Number(scaleVal) / 2) * 2;
        const baseFilter = `fps=${fpsVal},scale='min(${sVal},iw)':'min(${sVal},ih)':force_original_aspect_ratio=decrease,scale='trunc(iw/2)*2':'trunc(ih/2)*2',format=rgba,pad=${sVal}:${sVal}:(ow-iw)/2:(oh-ih)/2:color=#00000000,setsar=1`;
                await execFileAsync(resolveBin('ffmpeg'), [
            '-y',
            '-stream_loop', '-1',
            '-i', videoPath,
            '-t', String(dur),
            '-vf', baseFilter,
            '-vcodec', 'libwebp',
            '-lossless', '0',
            '-compression_level', '6',
            '-q:v', String(qVal),
            '-loop', '0',
            '-preset', 'picture',
            '-an',
            '-vsync', '0',
            outWebp
        ], { timeout: 120000 });
    };

    try {
        await encodeWebp(fps, scale, quality);
        if (fsSync.existsSync(outWebp) && fsSync.statSync(outWebp).size > 480 * 1024) {
            await encodeWebp(
                Math.max(fps - 1, 6),
                Math.max(Math.floor(scale * 0.85 / 2) * 2, 160),
                Math.max(quality - 6, 16)
            );
        }
        if (fsSync.existsSync(outWebp) && fsSync.statSync(outWebp).size > 480 * 1024) {
            await encodeWebp(5, 160, 14);
        }
        if (fsSync.existsSync(outWebp) && fsSync.statSync(outWebp).size > 480 * 1024) {
            await encodeWebp(4, 144, 12);
        }
        if (!fsSync.existsSync(outWebp)) {
            throw new Error('Gagal mengonversi video ke stiker WebP');
        }
        const rawWebp = fsSync.readFileSync(outWebp);
        if (!rawWebp.length) {
            throw new Error('Hasil konversi stiker video kosong');
        }
        return addExif(rawWebp, packname, author);
    } finally {
        try { if (fsSync.existsSync(outWebp)) fsSync.unlinkSync(outWebp); } catch (_) {}
    }
}

function patchProtoInstance(p) {
    const M = p?.Message
    if (!M || M.__audioStickerPatchedV3) return

    if (M.StickerMessage) {
        const prevStickerEncode = M.StickerMessage.encode
        M.StickerMessage.encode = function (message, writer) {
            const audio = message?.audioMessage
            if (audio && Object.prototype.hasOwnProperty.call(message, 'audioMessage')) {
                delete message.audioMessage
            }
            const w = prevStickerEncode.call(this, message, writer)
            if (audio && M.AudioMessage) {
                message.audioMessage = audio
                M.AudioMessage.encode(audio, w.uint32(210).fork()).ldelim()
            }
            return w
        }

        if (typeof M.StickerMessage.fromObject === 'function') {
            const prevStickerFromObj = M.StickerMessage.fromObject
            M.StickerMessage.fromObject = function (object) {
                const msg = prevStickerFromObj.call(this, object)
                if (object?.audioMessage) {
                    msg.audioMessage = M.AudioMessage?.fromObject
                        ? M.AudioMessage.fromObject(object.audioMessage)
                        : object.audioMessage
                }
                return msg
            }
        }
    }

    const prevMsgEncode = M.encode
    M.encode = function (message, writer) {
        const asm = message?.audioStickerMessage
        if (asm) {
            if (Object.prototype.hasOwnProperty.call(message, 'stickerMessage')) {
                delete message.stickerMessage
            }
            if (Object.prototype.hasOwnProperty.call(message, 'audioStickerMessage')) {
                delete message.audioStickerMessage
            }
        }
        const w = prevMsgEncode.call(this, message, writer)
        if (asm && M.FutureProofMessage) {
            message.audioStickerMessage = asm
            M.FutureProofMessage.encode(asm, w.uint32(1074).fork()).ldelim()
        }
        return w
    }

    if (typeof M.fromObject === 'function') {
        const prevMsgFromObj = M.fromObject
        M.fromObject = function (object) {
            const msg = prevMsgFromObj.call(this, object)
            if (object?.audioStickerMessage) {
                const inner = object.audioStickerMessage.message || object.audioStickerMessage
                if (inner?.stickerMessage && object.audioStickerMessage.message?.stickerMessage?.audioMessage) {
                    inner.stickerMessage.audioMessage = object.audioStickerMessage.message.stickerMessage.audioMessage
                }
                msg.audioStickerMessage = { message: inner }
                delete msg.stickerMessage
                if (inner) {
                    Object.setPrototypeOf(msg, inner)
                }
            }
            return msg
        }
    }

    M.__audioStickerPatchedV3 = true
}

function ensureAudioStickerPatched(proto) {
    patchProtoInstance(proto)
}

async function extractOggOpusFromVideo(inPath, targetDuration) {
    const tmpId = randomBytes(6).toString('hex')
    const outPath = path.join(os.tmpdir(), `bratlirik_aud_${tmpId}.ogg`)
    try {
        const dur = Math.min(Math.max(Number(targetDuration) || 15, 1), MAX_SMUSIK_SECONDS)
        const seconds = Math.max(1, Math.round(dur))
        await execFileAsync(
            resolveBin('ffmpeg'),
            [
                '-y',
                '-i', inPath,
                '-vn',
                '-map', '0:a:0',
                '-t', String(dur),
                '-af', 'aresample=48000:async=1:first_pts=0',
                '-c:a', 'libopus',
                '-b:a', '48k',
                '-vbr', 'on',
                '-compression_level', '10',
                '-ac', '1',
                '-ar', '48000',
                '-application', 'audio',
                '-avoid_negative_ts', 'make_zero',
                '-f', 'ogg',
                outPath
            ],
            { timeout: 120000 }
        )
        const oggBuffer = await fs.readFile(outPath)
        if (!oggBuffer || oggBuffer.length < 200) return null
        return { oggBuffer, seconds }
    } catch {
        return null
    } finally {
        await fs.unlink(outPath).catch(() => {})
    }
}

async function sendBratAudioSticker(bot, m, videoBuf, { packname, author }) {
    const { prepareWAMessageMedia, proto } = require('@whiskeysockets/baileys')
    const tmpId = randomBytes(6).toString('hex')
    const tmpMp4 = path.join(os.tmpdir(), `bratlirik_vid_${tmpId}.mp4`)
    try {
        await fs.writeFile(tmpMp4, videoBuf)
        const probed = await probeMediaInfo(tmpMp4)
        const dur = Math.min(Math.max(Number(probed?.duration) || 15, 1), MAX_SMUSIK_SECONDS)

        const rawSticker = await convertVideoToAnimatedStickerWebp(tmpMp4, dur, { packname, author })
        const stickerBuffer = rawSticker

        const audioExtracted = probed?.hasAudio !== false
            ? await extractOggOpusFromVideo(tmpMp4, dur)
            : null

        if (!audioExtracted || !bot?.waUploadToServer || typeof bot?.relayMessage !== 'function') {
            await bot.sendMessage(m.chat, { sticker: stickerBuffer }, { quoted: m.msg })
            return { sentAsAudioSticker: false, stickerSize: stickerBuffer.length }
        }

        ensureAudioStickerPatched(proto)
        const isNewsletter = typeof m.chat === 'string' && m.chat.endsWith('@newsletter')

        const { audioMessage } = await prepareWAMessageMedia(
            { audio: audioExtracted.oggBuffer, mimetype: 'audio/ogg; codecs=opus', ptt: true },
            { upload: bot.waUploadToServer, jid: m.chat }
        )
        audioMessage.seconds = audioExtracted.seconds
        audioMessage.ptt = true

        const prepared = await prepareWAMessageMedia(
            { sticker: stickerBuffer, isAnimated: true },
            { upload: bot.waUploadToServer, jid: m.chat }
        )
        prepared.stickerMessage.isAnimated = true
        prepared.stickerMessage.audioMessage = audioMessage

        if (!isNewsletter && m?.key?.id) {
            prepared.stickerMessage.contextInfo = {
                stanzaId: m.key.id,
                participant: m.sender || m.key.participant || m.chat,
                quotedMessage: m.msg.message
            }
        }

        const payload = isNewsletter
            ? { __proto__: prepared, audioStickerMessage: { message: prepared } }
            : {
                __proto__: prepared,
                audioStickerMessage: { message: prepared },
                messageContextInfo: { messageSecret: randomBytes(32) }
            }

        await bot.relayMessage(m.chat, payload, {})
        return {
            sentAsAudioSticker: true,
            stickerSize: stickerBuffer.length,
            audioSize: audioExtracted.oggBuffer.length,
            seconds: audioExtracted.seconds
        }
    } finally {
        await fs.unlink(tmpMp4).catch(() => {})
    }
}

const _exports = { sendBratAudioSticker }

export default _exports
export { _exports as 'module.exports' }
