// Dibuat dari fitur JJAM Haimiya MD (rezemd-cmd.js). Creator fitur asli: rnzdzy.
// Bagian di bawah "KODE ASLI" sengaja dibiarkan apa adanya supaya gampang dibandingkan.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
const { downloadContentFromMessage } = require("@whiskeysockets/baileys");
const limit = require("../limit");
const ui = require("./ui");

const ROOT = path.join(__dirname, "..", "..");

const _exports = function createJjam({ sock: reze, m, text = "", command = "jjam", prefix = ".", isOwner = false, isPremium = false }) {
        const isCreator = !!isOwner;
        const unlimited = !!(isOwner || isPremium);
        const ids = [m.sender, ...(m.altIds || [])];
        const body = m.text || "";
        const isCmd = false;
        const isRegistered = () => true; // cek .daftar sudah ditangani handler Haimiya
        const checkLimit = () => limit.isExhausted(ids, unlimited);
        let charged = false;
        const addLimit = () => { limit.add(ids, unlimited); charged = true; };
        const refundLimit = () => { if (charged) limit.refund(ids, unlimited); charged = false; };
        const Reply = (t) => reze.sendMessage(m.chat, { text: String(t) }, { quoted: m });
        const getCcSessionKey = () => `${m.chat}:${String(m.sender || "").split("@")[0].split(":")[0]}`;
        if (!global.__ccMakerSentIds) global.__ccMakerSentIds = new Map();
        const markCcSentMsg = ui.markSent;
        const sendNativeSingleSelect = ui.singleSelect;
        const sendNativeQuickButtons = ui.quickButtons;
        const createCcAiRichProgress = (title) => ui.progress(reze, m, title);

        const {
            amComputeAspectRatio,
            amResolveProjectChoice,
            amComputeEvenRenderOptions,
            amAnalyzePreset,
            amFormatCheckerReport,
            amBuildProjectPickerPayload,
            amBuildExportMenuPayload,
            amParseExportShortcut,
            amParseSimpleFlags,
            amFormatRenderError,
            amConfigureNativeEnv,
            amGetNativeBindingPath,
            amEnsureNativeReady
        } = require("./jjamHelper");


/* ===== KODE ASLI ===== */
        if (!global.__amRenderSessions) global.__amRenderSessions = new Map();
        if (!global.__amRenderActiveJobs) global.__amRenderActiveJobs = new Map();

        const AM_RENDER_TMP_DIR = path.join(ROOT, "tmp", "am-render");
        const AM_RENDER_CACHE_DIR = path.join(ROOT, ".am-render-cache");
        const AM_RENDER_MAX_MS = 30 * 60 * 1000;

        function pruneAmRenderSessions() {
            const now = Date.now();
            for (const [k, s] of global.__amRenderSessions.entries()) {
                if (!s || now - (s.updatedAt || s.createdAt || 0) > 10 * 60 * 1000) {
                    amCleanupFiles(s?.tempFiles || []);
                    global.__amRenderSessions.delete(k);
                }
            }
            if (!global.__amRenderBusy && fs.existsSync(AM_RENDER_TMP_DIR)) {
                try {
                    const activePaths = new Set();
                    for (const s of global.__amRenderSessions.values()) {
                        for (const fp of s?.tempFiles || []) activePaths.add(fp);
                    }
                    for (const entry of fs.readdirSync(AM_RENDER_TMP_DIR)) {
                        const fullPath = path.join(AM_RENDER_TMP_DIR, entry);
                        if (activePaths.has(fullPath)) continue;
                        try {
                            const st = fs.statSync(fullPath);
                            if (now - st.mtimeMs > 30 * 60 * 1000) {
                                fs.rmSync(fullPath, { recursive: true, force: true });
                            }
                        } catch (_) {}
                    }
                } catch (_) {}
            }
        }

        function amCleanupFiles(paths = []) {
            for (const p of paths) {
                if (p && typeof p === "string") {
                    try {
                        if (fs.existsSync(p)) fs.rmSync(p, { recursive: true, force: true });
                    } catch (_) {}
                }
            }
        }

        function amCreateInstance() {
            amConfigureNativeEnv();
            const amMod = require("am-render");
            const amEngine = String(process.env.AM_RENDER_ENGINE || "js").trim() || "js";
            const amOpts = {
                cacheDir: AM_RENDER_CACHE_DIR,
                engine: amEngine
            };
            if (typeof amGetNativeBindingPath === "function") {
                const bindingPath = amGetNativeBindingPath();
                if (bindingPath && fs.existsSync(bindingPath)) {
                    amOpts.nativeBinding = bindingPath;
                }
            }
            if (typeof amMod.createAM === "function") {
                return amMod.createAM(amOpts);
            }
            if (amMod.AM) return amMod.AM;
            throw new Error("Modul am-render tidak valid.");
        }

        function amSaveTempFile(buffer, prefixName = "am", ext = "bin") {
            if (!fs.existsSync(AM_RENDER_TMP_DIR)) {
                fs.mkdirSync(AM_RENDER_TMP_DIR, { recursive: true });
            }
            const filePath = path.join(
                AM_RENDER_TMP_DIR,
                `${prefixName}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.${ext}`
            );
            fs.writeFileSync(filePath, buffer);
            return filePath;
        }

        function amMimeToExt(mime = "", fallback = "bin") {
            const mLow = String(mime || "").toLowerCase();
            if (mLow.includes("png")) return "png";
            if (mLow.includes("webp")) return "webp";
            if (mLow.includes("jpeg") || mLow.includes("jpg")) return "jpg";
            if (mLow.includes("mp4")) return "mp4";
            if (mLow.includes("quicktime") || mLow.includes("mov")) return "mov";
            if (mLow.includes("mpeg") || mLow.includes("mp3")) return "mp3";
            if (mLow.includes("ogg") || mLow.includes("opus")) return "ogg";
            if (mLow.includes("wav")) return "wav";
            if (mLow.includes("m4a") || mLow.includes("aac")) return "m4a";
            if (mLow.includes("xml")) return "xml";
            return fallback;
        }

        async function amExtractMsgMedia(msgObj, allowedKinds = ["image", "video"]) {
            if (!msgObj) return null;
            const rawMsg = msgObj.message || msgObj;
            const unwrapped =
                rawMsg?.viewOnceMessage?.message ||
                rawMsg?.viewOnceMessageV2?.message ||
                rawMsg?.viewOnceMessageV2Extension?.message ||
                rawMsg?.ephemeralMessage?.message ||
                rawMsg?.documentWithCaptionMessage?.message ||
                rawMsg;

            const imgNode =
                msgObj.msg?.imageMessage ||
                unwrapped?.imageMessage ||
                (msgObj.type === "imageMessage" ? msgObj.msg || msgObj : null);
            const vidNode =
                msgObj.msg?.videoMessage ||
                unwrapped?.videoMessage ||
                (msgObj.type === "videoMessage" ? msgObj.msg || msgObj : null);
            const audNode =
                msgObj.msg?.audioMessage ||
                unwrapped?.audioMessage ||
                (msgObj.type === "audioMessage" ? msgObj.msg || msgObj : null);
            const docNode =
                msgObj.msg?.documentMessage ||
                unwrapped?.documentMessage ||
                (msgObj.type === "documentMessage" ? msgObj.msg || msgObj : null);

            const docMime = String(docNode?.mimetype || "").toLowerCase();
            const docName = String(docNode?.fileName || docNode?.title || "").toLowerCase();

            let detectedKind = null;
            let node = null;
            let dlType = null;
            let mime = "";

            if (imgNode && allowedKinds.includes("image")) {
                detectedKind = "image";
                node = imgNode;
                dlType = "image";
                mime = imgNode.mimetype || "image/jpeg";
            } else if (vidNode && allowedKinds.includes("video")) {
                detectedKind = "video";
                node = vidNode;
                dlType = "video";
                mime = vidNode.mimetype || "video/mp4";
            } else if (audNode && allowedKinds.includes("audio")) {
                detectedKind = "audio";
                node = audNode;
                dlType = "audio";
                mime = audNode.mimetype || "audio/ogg";
            } else if (docNode) {
                if (
                    allowedKinds.includes("image") &&
                    (/^image\//i.test(docMime) || /\.(png|jpe?g|webp|bmp)$/i.test(docName))
                ) {
                    detectedKind = "image";
                    node = docNode;
                    dlType = "document";
                    mime = /^image\//i.test(docMime) ? docMime : "image/jpeg";
                } else if (
                    allowedKinds.includes("video") &&
                    (/^video\//i.test(docMime) || /\.(mp4|mov|mkv|webm|avi)$/i.test(docName))
                ) {
                    detectedKind = "video";
                    node = docNode;
                    dlType = "document";
                    mime = /^video\//i.test(docMime) ? docMime : "video/mp4";
                } else if (
                    allowedKinds.includes("audio") &&
                    (/^audio\//i.test(docMime) || /\.(mp3|wav|ogg|opus|m4a|aac|flac)$/i.test(docName))
                ) {
                    detectedKind = "audio";
                    node = docNode;
                    dlType = "document";
                    mime = /^audio\//i.test(docMime) ? docMime : "audio/mpeg";
                } else if (
                    allowedKinds.includes("xml") &&
                    (docMime.includes("xml") || docName.endsWith(".xml"))
                ) {
                    detectedKind = "xml";
                    node = docNode;
                    dlType = "document";
                    mime = docMime || "application/xml";
                }
            }

            if (!detectedKind || !node) return null;

            let buffer = null;
            if (typeof msgObj.download === "function") {
                try {
                    buffer = await msgObj.download();
                } catch (_) {}
            }
            if (!buffer && typeof reze.downloadMediaMessage === "function") {
                try {
                    buffer = await reze.downloadMediaMessage(msgObj);
                } catch (_) {}
            }
            if (!buffer) {
                try {
                    const stream = await downloadContentFromMessage(node, dlType);
                    const chunks = [];
                    for await (const c of stream) chunks.push(c);
                    buffer = Buffer.concat(chunks);
                } catch (_) {}
            }

            if (!Buffer.isBuffer(buffer) || buffer.length === 0) return null;
            return { kind: detectedKind, buffer, mime };
        }

        async function amConvertAudioToMp3(inputPath) {
            const { execFile } = require("child_process");
            const { promisify } = require("util");
            const execFileAsync = promisify(execFile);
            const outMp3 = inputPath.replace(/\.[^.]+$/, "") + "_conv.mp3";
            const ffmpegBin = process.env.AM_FFMPEG || "ffmpeg";
            await execFileAsync(ffmpegBin, [
                "-y",
                "-i",
                inputPath,
                "-vn",
                "-ac",
                "2",
                "-ar",
                "44100",
                "-c:a",
                "libmp3lame",
                "-q:a",
                "2",
                outMp3
            ]);
            if (!fs.existsSync(outMp3) || fs.statSync(outMp3).size === 0) {
                throw new Error("Konversi audio ke MP3 gagal.");
            }
            return outMp3;
        }

        async function amLoadPresetWithRetry(am, presetSource, projArg = undefined, maxRetries = 2) {
            await amEnsureNativeReady();
            let lastErr = null;
            for (let attempt = 0; attempt <= maxRetries; attempt++) {
                try {
                    if (projArg !== undefined && projArg !== null && projArg !== "") {
                        await am.loadPreset(presetSource, projArg);
                    } else {
                        await am.loadPreset(presetSource);
                    }
                    await am.waitReady(120000);
                    return;
                } catch (err) {
                    lastErr = err;
                    const msg = String(err?.message || err || "");
                    if (/Native GLES binding missing/i.test(msg) && attempt === 0) {
                        await amEnsureNativeReady({ force: true });
                        continue;
                    }
                    const isTransient = /\bHTTP\s*50[0234]\b|<!doctype html|<html|ECONNRESET|ETIMEDOUT|socket hang up|fetch failed/i.test(
                        msg
                    );
                    if (!isTransient || attempt >= maxRetries) {
                        throw err;
                    }
                    await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
                }
            }
            throw lastErr;
        }

        async function amInspectPresetSource(
            presetSource,
            projectName = null,
            { inspectAllProjects = true, cachedProjects = null } = {}
        ) {
            const am = amCreateInstance();
            try {
                let requestedProject =
                    projectName !== null && projectName !== undefined && String(projectName).trim() !== ""
                        ? String(projectName).trim()
                        : null;

                if (requestedProject && Array.isArray(cachedProjects) && cachedProjects.length > 0) {
                    const cachedMatch = amResolveProjectChoice(cachedProjects, requestedProject);
                    if (cachedMatch.project?.name) {
                        requestedProject = cachedMatch.project.name;
                    }
                }

                const isRatioOrTitleQuery = Boolean(
                    requestedProject &&
                        !/^\d+$/.test(requestedProject) &&
                        !/\.(xml|amproj)$/i.test(requestedProject)
                );
                const isRatioQuery = Boolean(
                    requestedProject && /^\d{1,2}\s*[:/x]\s*\d{1,2}$/i.test(requestedProject)
                );

                if (requestedProject && !isRatioOrTitleQuery) {
                    const projArg = /^\d+$/.test(requestedProject) ? Number(requestedProject) : requestedProject;
                    await amLoadPresetWithRetry(am, presetSource, projArg);
                } else {
                    await amLoadPresetWithRetry(am, presetSource);
                }

                let state = am.getState ? am.getState() || {} : {};
                let rawProjects = am.getAvailableProjects ? am.getAvailableProjects() || [] : [];
                let slots = am.getMediaSlots ? am.getMediaSlots() || [] : [];
                let layers = am.getLayers ? am.getLayers() || [] : [];
                let texts = am.getTextLayers ? am.getTextLayers() || [] : [];
                let audioTracks = am.getAudioTracks ? am.getAudioTracks() || [] : [];
                let fonts = am.getFonts ? am.getFonts() || [] : [];

                const activeIdx = rawProjects.findIndex((p) => p && p.selected);
                const fallbackActiveIdx = activeIdx >= 0 ? activeIdx : 0;
                const hasCachedMeta =
                    Array.isArray(cachedProjects) &&
                    cachedProjects.length > 0 &&
                    cachedProjects.length === rawProjects.length;

                const enrichedProjects = [];
                for (let i = 0; i < rawProjects.length; i++) {
                    const p = rawProjects[i];
                    const isSel = Boolean(p?.selected) || (activeIdx === -1 && i === fallbackActiveIdx);
                    if (isSel || rawProjects.length === 1) {
                        const repSlots = slots.filter((s) => s && s.isReplaceable !== false);
                        enrichedProjects.push({
                            ...p,
                            index: i,
                            selected: isSel,
                            title: state.title || p.title || p.name,
                            width: Number(state.width) || 0,
                            height: Number(state.height) || 0,
                            aspectRatio: amComputeAspectRatio(state.width, state.height),
                            fps: Number(state.fps) || 30,
                            durationMs: Number(state.durationMs) || 0,
                            slotCount: repSlots.length > 0 ? repSlots.length : slots.length
                        });
                    } else if (hasCachedMeta) {
                        const cached = cachedProjects.find((c) => c.name === p.name) || cachedProjects[i] || {};
                        enrichedProjects.push({
                            ...cached,
                            ...p,
                            index: i,
                            title: p.title || cached.title || p.name
                        });
                    } else if (inspectAllProjects && i < 20 && typeof am.selectProject === "function") {
                        try {
                            const st = await am.selectProject(p.name);
                            const projSlots = am.getMediaSlots ? am.getMediaSlots() || [] : [];
                            const repProjSlots = projSlots.filter((s) => s && s.isReplaceable !== false);
                            enrichedProjects.push({
                                ...p,
                                index: i,
                                title: st?.title || p.title || p.name,
                                width: Number(st?.width) || 0,
                                height: Number(st?.height) || 0,
                                aspectRatio: amComputeAspectRatio(st?.width, st?.height),
                                fps: Number(st?.fps) || 30,
                                durationMs: Number(st?.durationMs) || 0,
                                slotCount: repProjSlots.length > 0 ? repProjSlots.length : projSlots.length
                            });
                        } catch (_) {
                            enrichedProjects.push({
                                ...p,
                                index: i,
                                width: 0,
                                height: 0,
                                aspectRatio: "-",
                                fps: 0,
                                durationMs: 0,
                                slotCount: null
                            });
                        }
                    } else {
                        enrichedProjects.push({
                            ...p,
                            index: i
                        });
                    }
                }

                if (isRatioOrTitleQuery && enrichedProjects.length > 0) {
                    const match = amResolveProjectChoice(enrichedProjects, requestedProject);
                    if (match.ambiguous) {
                        const choices = match.matches
                            .map((p) => `[${p.index}] ${p.aspectRatio || "-"} (${p.title || p.name})`)
                            .join(", ");
                        throw new Error(
                            `Ada beberapa project cocok untuk "${requestedProject}": ${choices}. Pilih nomor project.`
                        );
                    }
                    if (!match.project) {
                        if (isRatioQuery) {
                            const avail = enrichedProjects
                                .map((p, idx) => `[${idx}] ${p.aspectRatio || "-"} (${p.title || p.name})`)
                                .join(", ");
                            throw new Error(
                                `Rasio ${requestedProject} tidak tersedia di preset ini. Pilihan: ${avail}`
                            );
                        }
                        await am.loadPreset(presetSource, requestedProject);
                        await am.waitReady(120000);
                        state = am.getState ? am.getState() || {} : {};
                        slots = am.getMediaSlots ? am.getMediaSlots() || [] : [];
                        layers = am.getLayers ? am.getLayers() || [] : [];
                        texts = am.getTextLayers ? am.getTextLayers() || [] : [];
                        audioTracks = am.getAudioTracks ? am.getAudioTracks() || [] : [];
                        fonts = am.getFonts ? am.getFonts() || [] : [];
                    } else if (!match.project.selected && typeof am.selectProject === "function") {
                        await am.selectProject(match.project.name);
                        state = am.getState ? am.getState() || {} : {};
                        slots = am.getMediaSlots ? am.getMediaSlots() || [] : [];
                        layers = am.getLayers ? am.getLayers() || [] : [];
                        texts = am.getTextLayers ? am.getTextLayers() || [] : [];
                        audioTracks = am.getAudioTracks ? am.getAudioTracks() || [] : [];
                        fonts = am.getFonts ? am.getFonts() || [] : [];
                        for (const ep of enrichedProjects) {
                            ep.selected = ep.name === match.project.name;
                        }
                    }
                }

                return {
                    state,
                    projects: enrichedProjects,
                    slots,
                    layers,
                    texts,
                    audioTracks,
                    fonts
                };
            } finally {
                await am.close().catch(() => {});
            }
        }

        async function amRunRenderFlow({
            presetSource,
            presetLabel = "",
            projectName = null,
            mediaInputs = [],
            audioInput = null,
            textEdits = [],
            resolution = 540,
            fps = 30,
            quality = "high",
            audioEnabled = true,
            cleanupFiles = []
        }) {
            if (global.__amRenderBusy && global.__amRenderActiveJobs?.size > 0) {
                const now = Date.now();
                let allStale = true;
                for (const [k, job] of global.__amRenderActiveJobs.entries()) {
                    if (now - (job?.startedAt || 0) > AM_RENDER_MAX_MS + 60000) {
                        try {
                            if (typeof job?.am?.cancelRender === "function") job.am.cancelRender();
                        } catch (_) {}
                        try {
                            await job?.am?.close();
                        } catch (_) {}
                        global.__amRenderActiveJobs.delete(k);
                    } else {
                        allStale = false;
                    }
                }
                if (allStale) global.__amRenderBusy = false;
            }

            if (global.__amRenderBusy) {
                amCleanupFiles(cleanupFiles);
                return Reply("`⌜ ᴊᴊᴀᴍ ᴀɴᴛʀᴇᴀɴ ⌟`\n> ◦  sᴛᴀᴛᴜs : Server sedang merender video JJAM lain.\n> ◦  ɪɴғᴏ : Tunggu sebentar lalu coba lagi.");
            }
            if (typeof checkLimit === "function" && checkLimit(m.sender, isPremium, isCreator)) {
                amCleanupFiles(cleanupFiles);
                return Reply(global.mess?.limit || "`⌜ ᴊᴊᴀᴍ ʟɪᴍɪᴛ ⌟`\n> ◦  sᴛᴀᴛᴜs : Limit harian kamu habis.");
            }

            global.__amRenderBusy = true;
            const tempFilesToClean = [...cleanupFiles];
            const outPath = amSaveTempFile(Buffer.alloc(0), "jjam_out", "mp4");
            tempFilesToClean.push(outPath);

            await reze.sendMessage(m.chat, { react: { text: "🎬", key: m.key } });
            const richProgress = createCcAiRichProgress("JJAM - AM Render", "jjam render");
            const am = amCreateInstance();
            const jobKey = getCcSessionKey();
            const abortCtrl = new AbortController();
            const maxMinutes = Math.round(AM_RENDER_MAX_MS / 60000);
            let timedOut = false;
            let lastPct = -1;
            const renderTimeout = setTimeout(() => {
                timedOut = true;
                try {
                    abortCtrl.abort(new Error(`Render melebihi batas waktu ${maxMinutes} menit.`));
                    if (typeof am.cancelRender === "function") am.cancelRender();
                } catch (_) {}
            }, AM_RENDER_MAX_MS);
            global.__amRenderActiveJobs.set(jobKey, { am, chat: m.chat, startedAt: Date.now() });

            try {
                await richProgress.update(
                    "Memuat preset Alight Motion...",
                    "Load Preset",
                    presetLabel || (typeof presetSource === "string" ? presetSource.slice(0, 80) : "XML Preset")
                );

                if (projectName !== null && projectName !== undefined && String(projectName).trim() !== "") {
                    const reqProj = String(projectName).trim();
                    const isRatioOrTitle = !/^\d+$/.test(reqProj) && !/\.(xml|amproj)$/i.test(reqProj);
                    if (isRatioOrTitle && typeof am.selectProject === "function") {
                        await amLoadPresetWithRetry(am, presetSource);
                        const availProjs = am.getAvailableProjects ? am.getAvailableProjects() || [] : [];
                        if (availProjs.length > 0) {
                            const initState = am.getState ? am.getState() || {} : {};
                            const projsWithRatio = [];
                            for (let i = 0; i < availProjs.length; i++) {
                                const p = availProjs[i];
                                if (p.selected || availProjs.length === 1) {
                                    projsWithRatio.push({
                                        ...p,
                                        index: i,
                                        aspectRatio: amComputeAspectRatio(initState.width, initState.height)
                                    });
                                } else if (i < 20) {
                                    try {
                                        const st = await am.selectProject(p.name);
                                        projsWithRatio.push({
                                            ...p,
                                            index: i,
                                            title: st?.title || p.title || p.name,
                                            aspectRatio: amComputeAspectRatio(st?.width, st?.height)
                                        });
                                    } catch (_) {
                                        projsWithRatio.push({ ...p, index: i, aspectRatio: "-" });
                                    }
                                }
                            }
                            const match = amResolveProjectChoice(projsWithRatio, reqProj);
                            if (match.ambiguous) {
                                const opts = match.matches
                                    .map((p) => `[${p.index}] ${p.aspectRatio || "-"} (${p.title || p.name})`)
                                    .join(", ");
                                throw new Error(`Ada beberapa project cocok untuk "${reqProj}": ${opts}. Gunakan nomor index.`);
                            }
                            if (match.project) {
                                await am.selectProject(match.project.name);
                            } else if (/^\d{1,2}\s*[:/x]\s*\d{1,2}$/i.test(reqProj)) {
                                const availStr = projsWithRatio
                                    .map((p, idx) => `[${idx}] ${p.aspectRatio || "-"} (${p.title || p.name})`)
                                    .join(", ");
                                throw new Error(`Rasio ${reqProj} tidak tersedia di preset. Tersedia: ${availStr}`);
                            } else {
                                await amLoadPresetWithRetry(am, presetSource, reqProj);
                            }
                        }
                    } else {
                        const projArg = /^\d+$/.test(reqProj) ? Number(reqProj) : reqProj;
                        await amLoadPresetWithRetry(am, presetSource, projArg);
                    }
                } else {
                    await amLoadPresetWithRetry(am, presetSource);
                }

                if (typeof addLimit === "function") {
                    addLimit(m.sender, isPremium, isCreator);
                }

                const state = am.getState ? am.getState() || {} : {};
                const allSlots = am.getMediaSlots ? am.getMediaSlots() || [] : [];
                const replaceableSlots = allSlots.filter((s) => s && s.isReplaceable !== false);
                const slots = replaceableSlots.length > 0 ? replaceableSlots : allSlots;
                const textLayers = am.getTextLayers ? am.getTextLayers() || [] : [];
                const title = state.title || presetLabel || "AM Project";

                let appliedMedia = 0;
                if (mediaInputs.length > 0 && slots.length > 0) {
                    const maxApply = Math.min(mediaInputs.length, slots.length);
                    await richProgress.update(
                        `Memasang ${maxApply} media ke slot preset...`,
                        "Apply Media",
                        `Total slot preset: ${slots.length}`
                    );
                    for (let i = 0; i < maxApply; i++) {
                        const slot = slots[i];
                        const slotTarget = slot.id ?? slot.index ?? i;
                        try {
                            await am.applyMedia(slotTarget, mediaInputs[i]);
                            appliedMedia++;
                        } catch (mediaErr) {
                            throw new Error(
                                `Gagal memasang media slot [${i}] (${slot.name || slotTarget}): ${extractCcApiErrMsg(mediaErr)}`
                            );
                        }
                    }
                }

                let appliedTexts = 0;
                if (Array.isArray(textEdits) && textEdits.length > 0 && textLayers.length > 0) {
                    await richProgress.update(
                        `Mengubah ${textEdits.length} teks preset...`,
                        "Edit Teks",
                        `Menyesuaikan layer teks`
                    );
                    for (const editItem of textEdits) {
                        let targetLayer = null;
                        if (editItem.target !== null && editItem.target !== undefined) {
                            const idxNum = Number(editItem.target);
                            if (Number.isInteger(idxNum) && textLayers[idxNum]) {
                                targetLayer = textLayers[idxNum];
                            } else {
                                targetLayer = textLayers.find(
                                    (t) =>
                                        t.key === editItem.target ||
                                        t.id === editItem.target ||
                                        String(t.name || "").toLowerCase() === String(editItem.target).toLowerCase()
                                );
                            }
                        } else if (textLayers[appliedTexts]) {
                            targetLayer = textLayers[appliedTexts];
                        }
                        if (targetLayer) {
                            await am.setText(targetLayer.key || targetLayer.id, String(editItem.value || ""));
                            appliedTexts++;
                        }
                    }
                }

                let audioStatusLabel = audioEnabled ? "Bawaan Preset" : "Dimatikan";
                if (audioInput && audioEnabled !== false) {
                    await richProgress.update(
                        "Memasang audio custom...",
                        "Set Audio",
                        typeof audioInput === "string" && audioInput.length < 80 ? audioInput : "Audio custom"
                    );
                    let finalAudio = audioInput;
                    if (typeof audioInput === "string" && fs.existsSync(audioInput) && !/\.mp3$/i.test(audioInput)) {
                        try {
                            const mp3Path = await amConvertAudioToMp3(audioInput);
                            tempFilesToClean.push(mp3Path);
                            finalAudio = mp3Path;
                        } catch (_) {}
                    }
                    try {
                        await am.setAudio(finalAudio);
                        audioStatusLabel = "Custom Audio";
                    } catch (audErr) {
                        throw new Error(`Gagal memasang audio custom: ${extractCcApiErrMsg(audErr)}`);
                    }
                }

                const evenDims = amComputeEvenRenderOptions(state, resolution);
                const dimLabel = `${evenDims.width}x${evenDims.height}`;

                let lastProgressUpdate = 0;
                const doRender = async (withAudio) => {
                    return await am.renderVideo({
                        height: evenDims.height,
                        fps,
                        quality,
                        audio: withAudio,
                        signal: abortCtrl.signal,
                        outputFile: outPath,
                        overwrite: true,
                        onProgress: (p) => {
                            const pct = Math.min(99, Math.max(0, Math.round(Number(p?.progressPct) || 0)));
                            const now = Date.now();
                            if (now - lastProgressUpdate >= 2500 && pct !== lastPct) {
                                lastProgressUpdate = now;
                                lastPct = pct;
                                const frameTxt =
                                    p?.currentFrame && p?.totalFrames
                                        ? `Frame ${p.currentFrame}/${p.totalFrames}`
                                        : p?.phase || "rendering";
                                richProgress.update(
                                    `${pct}% • Merender (${frameTxt})`,
                                    `[${buildCcProgressBar(pct)}] ${pct}%`,
                                    `${title} • ${dimLabel} @ ${fps}fps`
                                );
                            }
                        }
                    });
                };

                await richProgress.update(
                    `0% • Memulai render ${dimLabel} @ ${fps}fps...`,
                    "Merender Video",
                    `${title} (${quality})`
                );

                let audioFallbackNote = "";
                let report;
                try {
                    report = await doRender(audioEnabled !== false);
                } catch (renderErr) {
                    const msgLow = String(renderErr?.message || "").toLowerCase();
                    if (
                        audioEnabled !== false &&
                        (msgLow.includes("audio") ||
                            msgLow.includes("soundtrack") ||
                            msgLow.includes("retim") ||
                            msgLow.includes("loop"))
                    ) {
                        audioFallbackNote = "Catatan: Audio preset tidak didukung di Node (retiming/loop/missing), dirender tanpa audio.";
                        audioStatusLabel = "Tanpa Audio (Fallback)";
                        await richProgress.update(
                            "Audio preset tidak didukung, mencoba render ulang tanpa audio...",
                            "Retry Tanpa Audio",
                            audioFallbackNote
                        );
                        report = await doRender(false);
                    } else {
                        throw renderErr;
                    }
                }

                if (!fs.existsSync(outPath) || fs.statSync(outPath).size < 1000) {
                    throw new Error("Hasil render MP4 kosong atau tidak ditemukan.");
                }

                await richProgress.update(
                    "99% • Mengirim video ke WhatsApp...",
                    "Mengirim Video",
                    `${title} siap dikirim.`
                );

                const videoBuf = fs.readFileSync(outPath);
                const sizeMB = (videoBuf.length / 1024 / 1024).toFixed(2);
                const durSec = report?.durationSec
                    ? `${Number(report.durationSec).toFixed(1)}s`
                    : state.durationMs
                      ? `${(Number(state.durationMs) / 1000).toFixed(1)}s`
                      : "-";

                const renderedRatio = amComputeAspectRatio(state.width, state.height);
                const caption =
                    `\`⌜ ᴊᴊᴀᴍ ʀᴇɴᴅᴇʀ ᴅᴏɴᴇ ⌟\`\n` +
                    `> ◦  ᴛɪᴛʟᴇ : *${title}*\n` +
                    `> ◦  ᴇɴɢɪɴᴇ : am-render (Native GLES)\n` +
                    `> ◦  ᴘʀᴏᴊᴇᴄᴛ : ${projectName || "Default"} (${renderedRatio})\n` +
                    `> ◦  ʀᴇs : ${dimLabel} (${resolution}p) @ ${fps}fps (${quality})\n` +
                    `> ◦  ᴅᴜʀᴀsɪ : ${durSec} | ${sizeMB} MB\n` +
                    `> ◦  sʟᴏᴛ ᴛᴇʀɪsɪ : ${appliedMedia}/${slots.length}\n` +
                    `> ◦  ᴀᴜᴅɪᴏ : ${audioStatusLabel}` +
                    (appliedTexts > 0 ? `\n> ◦  ᴛᴇᴋs ᴅɪᴜʙᴀʜ : ${appliedTexts}` : "") +
                    `\n\`⌞─────────────────⌟\`` +
                    (audioFallbackNote ? `\n\n${audioFallbackNote}` : "") +
                    `\n\n_Creator: rnzdzy - since 2024-2026_`;

                try {
                    const vidSent = await reze.sendMessage(
                        m.chat,
                        {
                            video: videoBuf,
                            mimetype: "video/mp4",
                            fileName: `jjam_${Date.now()}.mp4`,
                            caption
                        },
                        { quoted: m }
                    );
                    markCcSentMsg(vidSent);
                } catch (_) {
                    const docSent = await reze.sendMessage(
                        m.chat,
                        {
                            document: videoBuf,
                            mimetype: "video/mp4",
                            fileName: `jjam_${Date.now()}.mp4`,
                            caption
                        },
                        { quoted: m }
                    );
                    markCcSentMsg(docSent);
                }

                await reze.sendMessage(m.chat, { react: { text: "✅", key: m.key } });
                await richProgress.finish(
                    `Selesai - ${title} (${durSec}, ${sizeMB} MB)`,
                    "Selesai",
                    `Render sukses menggunakan JJAM Native.`
                );
            } catch (err) {
                const errMsg = amFormatRenderError(err, {
                    timedOut,
                    maxMinutes,
                    progressPct: Math.max(0, lastPct)
                });
                console.error("[JJAM RENDER ERROR]", errMsg);
                refundLimit();
                await reze.sendMessage(m.chat, { react: { text: "❌", key: m.key } });
                await richProgress.finish(`Gagal: ${errMsg}`, "Gagal", errMsg);
                await Reply(`\`⌜ ᴊᴊᴀᴍ ʀᴇɴᴅᴇʀ ɢᴀɢᴀʟ ⌟\`\n> ◦  ᴘᴇsᴀɴ : ${errMsg}\n\`⌞─────────────────⌟\``);
            } finally {
                clearTimeout(renderTimeout);
                global.__amRenderActiveJobs.delete(jobKey);
                await am.close().catch(() => {});
                amCleanupFiles(tempFilesToClean);
                global.__amRenderBusy = false;
            }
        }

        async function amExecuteSessionRender(sessKey, sess) {
            if (!sess || sess.rendering) return;
            sess.rendering = true;
            global.__amRenderSessions.delete(sessKey);
            return await amRunRenderFlow({
                presetSource: sess.presetSource,
                presetLabel: sess.presetLabel,
                projectName: sess.projectName,
                mediaInputs: sess.mediaInputs,
                audioInput: sess.audioInput,
                textEdits: sess.textEdits,
                resolution: sess.resolution,
                fps: sess.fps,
                quality: sess.quality,
                audioEnabled: sess.audioEnabled !== false,
                cleanupFiles: sess.tempFiles
            });
        }

        async function amSendExportSettingsMenu(sess) {
            if (!sess) return;
            sess.stage = "export";
            sess.updatedAt = Date.now();
            const payload = amBuildExportMenuPayload(sess, { prefix, command: "jjam" });
            const sentMenu = await sendNativeSingleSelect(reze, m, payload);
            markCcSentMsg(sentMenu);
            return sentMenu;
        }

        async function amSendMediaCollectCard(sess, headerLine = null) {
            const count = sess.mediaInputs.length;
            const target = sess.targetSlots;
            const analysis = sess.analysis || {};
            const title = analysis.title || sess.presetLabel || "AM Preset";
            const totalProjects = Number(analysis.totalProjects) || analysis.projects?.length || 1;
            const totalRatios = Number(analysis.totalRatios) || analysis.availableRatios?.length || 1;
            const ratioSummary =
                Array.isArray(analysis.availableRatios) && analysis.availableRatios.length > 0
                    ? `${totalRatios} rasio (${analysis.availableRatios.join(", ")})`
                    : `${analysis.aspectRatio || "-"}`;
            const audioLbl = sess.audioEnabled === false
                ? "Mute"
                : sess.audioInput
                  ? "Custom Audio"
                  : analysis.audio?.hasAudio
                    ? "Ada"
                    : "Tidak ada";

            const bodyText =
                (headerLine ? `${headerLine}\n\n` : "") +
                `\`⌜ ᴊᴊᴀᴍ - ᴘᴀsᴀɴɢ ᴍᴇᴅɪᴀ & ᴀᴜᴅɪᴏ ⌟\`\n` +
                `> ◦  ᴘʀᴇsᴇᴛ : *${title}*${sess.projectName ? ` (${sess.projectName})` : ""}\n` +
                `> ◦  ʀᴇs / ᴅᴜʀᴀsɪ : ${analysis.width || "?"}x${analysis.height || "?"} (*${analysis.aspectRatio || "-"}*) | ${analysis.durationSec || "-"}s\n` +
                `> ◦  ʀᴀsɪᴏ ᴘʀᴇsᴇᴛ : ${ratioSummary}${totalProjects > 1 ? ` | ${totalProjects} project` : ""}\n` +
                `> ◦  sʟᴏᴛ ᴍᴇᴅɪᴀ : *${count}/${target} terpasang* (${analysis.photoSlotCount || 0} foto${analysis.videoSlotCount ? `, ${analysis.videoSlotCount} video` : ""})\n` +
                `> ◦  ᴄᴄ : ${analysis.cc?.summary || "-"} | ᴀᴜᴅɪᴏ : ${audioLbl}\n` +
                `\`⌞─────────────────⌟\`\n\n` +
                (target === 0
                    ? `Preset ini tidak memerlukan slot foto.\n• Kirim audio/VN/MP3 jika ingin ganti audio bawaan (opsional).\n• Ketik *gas* untuk memilih resolusi & pengaturan ekspor.\n\n`
                    : count >= target
                      ? `Semua slot media (*${count}/${target}*) sudah terpasang.\n• Kirim audio/VN/MP3 jika ingin ganti audio bawaan (opsional).\n• Jika sudah siap, ketik *gas* untuk memilih resolusi & pengaturan ekspor.\n\n`
                      : `*Langkah selanjutnya:*\n• Kirim *${target - count}* foto/video lagi ke chat ini (atau *${prefix}amadd*).\n• Kirim audio/VN/MP3 (atau *${prefix}amadd audio*) jika ingin ganti audio.\n• Jika sudah semua, ketik *gas* untuk memilih resolusi sebelum ekspor.\n\n`) +
                `_Creator: rnzdzy - since 2024-2026_`;

            const buttons = [
                ...(count >= target || count > 0
                    ? [{ id: `${prefix}jjam gas`, text: count >= target ? "Gas - Atur Resolusi & Ekspor" : `Gas (${count}/${target} Media)` }]
                    : []),
                ...(totalProjects > 1 ? [{ id: `${prefix}jjam project`, text: "Ganti Rasio / Project" }] : []),
                { id: `${prefix}jjam batal`, text: "Batal" }
            ];
            const sentCard = await sendNativeQuickButtons(reze, m, {
                caption: bodyText,
                buttons,
                fallbackText: bodyText
            });
            markCcSentMsg(sentCard);
            return sentCard;
        }

        async function amStartInteractiveSession(
            presetSource,
            presetLabel = "",
            {
                projectName = null,
                initialMedia = [],
                initialAudio = null,
                textEdits = [],
                resolution = 540,
                fps = 30,
                quality = "high",
                audioEnabled = true,
                autoExport = false
            } = {}
        ) {
            pruneAmRenderSessions();
            await reze.sendMessage(m.chat, { react: { text: "⏳", key: m.key } });
            const info = await amInspectPresetSource(presetSource, projectName);
            const rawXml = typeof presetSource === "string" && presetSource.includes("<scene") ? presetSource : null;
            const analysis = amAnalyzePreset(info, rawXml);
            const projects = Array.isArray(info.projects) ? info.projects : [];
            const replaceableSlots = (info.slots || []).filter((s) => s && s.isReplaceable !== false);
            const slots = replaceableSlots.length > 0 ? replaceableSlots : info.slots || [];
            const targetSlots = slots.length;

            const shouldAskProject =
                projects.length > 1 &&
                !projectName &&
                !(autoExport && (targetSlots === 0 || initialMedia.length >= targetSlots));

            if (autoExport && !shouldAskProject && (targetSlots === 0 || initialMedia.length >= targetSlots)) {
                return await amRunRenderFlow({
                    presetSource,
                    presetLabel: info.state?.title || presetLabel,
                    projectName,
                    mediaInputs: initialMedia,
                    audioInput: initialAudio,
                    textEdits,
                    resolution,
                    fps,
                    quality,
                    audioEnabled
                });
            }

            const sessKey = getCcSessionKey();
            const prevSess = global.__amRenderSessions.get(sessKey);
            if (prevSess && !prevSess.rendering) {
                amCleanupFiles(prevSess.tempFiles || []);
                global.__amRenderSessions.delete(sessKey);
            }
            const tempFiles = initialMedia.filter((p) => typeof p === "string" && p.startsWith(AM_RENDER_TMP_DIR));
            if (initialAudio && typeof initialAudio === "string" && initialAudio.startsWith(AM_RENDER_TMP_DIR)) {
                tempFiles.push(initialAudio);
            }

            const selectedProj = projects.find((p) => p && p.selected) || projects[0] || null;
            const sess = {
                stage: shouldAskProject ? "project" : "media",
                presetSource,
                presetLabel: info.state?.title || presetLabel,
                rawXml,
                projectName: selectedProj?.name || projectName || null,
                info,
                analysis,
                targetSlots,
                mediaInputs: [...initialMedia],
                audioInput: initialAudio,
                textEdits: [...textEdits],
                resolution,
                fps,
                quality,
                audioEnabled,
                tempFiles,
                createdAt: Date.now(),
                updatedAt: Date.now(),
                rendering: false,
                _queue: Promise.resolve()
            };
            global.__amRenderSessions.set(sessKey, sess);
            await reze.sendMessage(m.chat, { react: { text: "✅", key: m.key } });

            if (shouldAskProject) {
                const pickerPayload = amBuildProjectPickerPayload(sess.analysis, { prefix, command: "jjam" });
                const sentPicker = await sendNativeSingleSelect(reze, m, pickerPayload);
                markCcSentMsg(sentPicker);
                return sentPicker;
            }

            await amSendMediaCollectCard(
                sess,
                projects.length > 1
                    ? `Project & Rasio aktif: *${selectedProj?.title || sess.presetLabel}* (*${analysis.aspectRatio}*). Ketik *${prefix}jjam project* jika ingin ganti rasio.`
                    : null
            );
        }


        function buildCcProgressBar(percent, length = 10) {
            const p = Math.min(100, Math.max(0, Number(percent) || 0));
            const filled = Math.round((p / 100) * length);
            return "█".repeat(filled) + "░".repeat(length - filled);
        }

        function extractCcApiErrMsg(err) {
            const d = err?.response?.data;
            if (d && typeof d === "object") {
                return d.msg || d.message || d.error || err.message || "Terjadi kesalahan pada API";
            }
            if (d && typeof d === "string") return d.slice(0, 200);
            return err?.msg || err?.message || err?.error || String(err || "Unknown error");
        }

        async function intercept() {
        pruneAmRenderSessions();
        const amSessKey = getCcSessionKey();
        const isBotOwnAmMsg = Boolean(m.isBaileys || (m.key?.id && global.__ccMakerSentIds.has(m.key.id)));
        const activeAmSession = !isCmd && !isBotOwnAmMsg ? global.__amRenderSessions.get(amSessKey) : null;
        if (activeAmSession && !activeAmSession.rendering) {
            const amPlainText = String(body || m.text || "").trim().toLowerCase();
            if (["batal", "cancel", "stop"].includes(amPlainText)) {
                amCleanupFiles(activeAmSession.tempFiles || []);
                global.__amRenderSessions.delete(amSessKey);
                return Reply("`⌜ ᴊᴊᴀᴍ ⌟`\n> ◦  sᴛᴀᴛᴜs : Sesi JJAM dibatalkan.\n`⌞─────────────────⌟`");
            }

            if (activeAmSession.stage === "project" && amPlainText) {
                const projects = activeAmSession.analysis?.projects || activeAmSession.info?.projects || [];
                const match = amResolveProjectChoice(projects, amPlainText);
                if (match.ambiguous) {
                    const opts = match.matches
                        .map((p) => `*[${p.index}]* ${p.aspectRatio || "-"} (${p.width || "?"}x${p.height || "?"}) — ${p.title || p.name}`)
                        .join("\n> ◦  ");
                    return Reply(
                        `\`⌜ ᴊᴊᴀᴍ - ᴘɪʟɪʜ ɴᴏᴍᴏʀ ⌟\`\n> ◦  ɪɴғᴏ : Ada beberapa project dengan rasio/nama tersebut:\n> ◦  ${opts}\n\`⌞─────────────────⌟\``
                    );
                }
                if (match.project) {
                    await reze.sendMessage(m.chat, { react: { text: "⏳", key: m.key } });
                    const pickedName = match.project.name;
                    const newInfo = await amInspectPresetSource(activeAmSession.presetSource, pickedName, {
                        cachedProjects: activeAmSession.info?.projects
                    });
                    const newAnalysis = amAnalyzePreset(newInfo, activeAmSession.rawXml);
                    const repSlots = (newInfo.slots || []).filter((s) => s && s.isReplaceable !== false);
                    const slots = repSlots.length > 0 ? repSlots : newInfo.slots || [];
                    activeAmSession.projectName = pickedName;
                    activeAmSession.presetLabel = newInfo.state?.title || activeAmSession.presetLabel;
                    activeAmSession.info = newInfo;
                    activeAmSession.analysis = newAnalysis;
                    activeAmSession.targetSlots = slots.length;
                    activeAmSession.updatedAt = Date.now();
                    await reze.sendMessage(m.chat, { react: { text: "✅", key: m.key } });
                    if (activeAmSession.targetSlots === 0 || activeAmSession.mediaInputs.length >= activeAmSession.targetSlots) {
                        return await amSendExportSettingsMenu(activeAmSession);
                    }
                    activeAmSession.stage = "media";
                    return await amSendMediaCollectCard(
                        activeAmSession,
                        `Project & Rasio dipilih: *${match.project.title || pickedName}* (*${newAnalysis.aspectRatio}* • ${newAnalysis.width}x${newAnalysis.height}).`
                    );
                }
                if (/^\d+$/.test(amPlainText) || /^\d{1,2}\s*[:/x]\s*\d{1,2}$/i.test(amPlainText)) {
                    const avail = projects
                        .map((p, idx) => `*[${idx}]* ${p.aspectRatio || "-"} (${p.title || p.name})`)
                        .join("\n> ◦  ");
                    return Reply(
                        `\`⌜ ᴊᴊᴀᴍ - ʀᴀsɪᴏ / ᴘʀᴏᴊᴇᴄᴛ ᴛɪᴅᴀᴋ ᴀᴅᴀ ⌟\`\n> ◦  ᴘɪʟɪʜᴀɴ ᴛᴇʀsᴇᴅɪᴀ :\n> ◦  ${avail}\n\`⌞─────────────────⌟\``
                    );
                }
            }

            const incomingAmMedia = await amExtractMsgMedia(m, ["image", "video", "audio"]);
            const shortcut = amParseExportShortcut(amPlainText);

            if (!incomingAmMedia && shortcut.matched) {
                Object.assign(activeAmSession, shortcut.updates);
                activeAmSession.updatedAt = Date.now();

                if (activeAmSession.stage === "export") {
                    if (shortcut.triggerExport) {
                        return await amExecuteSessionRender(amSessKey, activeAmSession);
                    }
                    return await amSendExportSettingsMenu(activeAmSession);
                }

                return await amSendExportSettingsMenu(activeAmSession);
            }

            if (incomingAmMedia) {
                activeAmSession._queue = activeAmSession._queue
                    .then(async () => {
                        if (activeAmSession.rendering) return;
                        try {
                            await reze.sendMessage(m.chat, { react: { text: "⏳", key: m.key } });
                            const ext = amMimeToExt(
                                incomingAmMedia.mime,
                                incomingAmMedia.kind === "audio"
                                    ? "ogg"
                                    : incomingAmMedia.kind === "video"
                                      ? "mp4"
                                      : "jpg"
                            );
                            const savedPath = amSaveTempFile(incomingAmMedia.buffer, "am_in", ext);
                            activeAmSession.tempFiles.push(savedPath);
                            activeAmSession.updatedAt = Date.now();

                            if (incomingAmMedia.kind === "audio") {
                                activeAmSession.audioInput = savedPath;
                                activeAmSession.audioEnabled = true;
                                await reze.sendMessage(m.chat, { react: { text: "✅", key: m.key } });
                                if (activeAmSession.stage === "project") {
                                    const pickerPayload = amBuildProjectPickerPayload(activeAmSession.analysis, {
                                        prefix,
                                        command: "jjam",
                                        headerNote: "Audio custom terpasang! Pilih rasio/project preset terlebih dahulu:"
                                    });
                                    const sentPicker = await sendNativeSingleSelect(reze, m, pickerPayload);
                                    markCcSentMsg(sentPicker);
                                    return;
                                }
                                if (activeAmSession.stage === "export") {
                                    if (shortcut.matched && shortcut.triggerExport) {
                                        return await amExecuteSessionRender(amSessKey, activeAmSession);
                                    }
                                    return await amSendExportSettingsMenu(activeAmSession);
                                }
                                if (shortcut.matched && shortcut.triggerExport) {
                                    return await amSendExportSettingsMenu(activeAmSession);
                                }
                                const curCount = activeAmSession.mediaInputs.length;
                                const curTarget = activeAmSession.targetSlots;
                                const audMsg =
                                    `\`⌜ ᴊᴊᴀᴍ - ᴀᴜᴅɪᴏ ᴅɪᴘᴀsᴀɴɢ ⌟\`\n` +
                                    `> ◦  ᴀᴜᴅɪᴏ : Custom Audio terpasang\n` +
                                    `> ◦  sʟᴏᴛ ᴍᴇᴅɪᴀ : *${curCount}/${curTarget} terpasang*\n` +
                                    `\`⌞─────────────────⌟\`\n` +
                                    (curCount >= curTarget
                                        ? `Media & audio siap. Ketik *gas* untuk memilih resolusi & pengaturan ekspor.`
                                        : `Kirim *${curTarget - curCount}* media lagi, lalu ketik *gas* untuk memilih resolusi & ekspor.`);
                                const audBtn = await sendNativeQuickButtons(reze, m, {
                                    caption: audMsg,
                                    buttons: [
                                        ...(curCount >= curTarget || curCount > 0
                                            ? [{ id: `${prefix}jjam gas`, text: "Gas - Atur Resolusi & Ekspor" }]
                                            : []),
                                        { id: `${prefix}jjam batal`, text: "Batal" }
                                    ],
                                    fallbackText: audMsg
                                });
                                markCcSentMsg(audBtn);
                                return;
                            }

                            const target = activeAmSession.targetSlots;
                            if (target > 0 && activeAmSession.mediaInputs.length >= target) {
                                await reze.sendMessage(m.chat, { react: { text: "✅", key: m.key } });
                                if (shortcut.matched && shortcut.triggerExport) {
                                    return await amSendExportSettingsMenu(activeAmSession);
                                }
                                const fullMsg =
                                    `\`⌜ ᴊᴊᴀᴍ - sʟᴏᴛ sᴜᴅᴀʜ ᴘᴇɴᴜʜ ⌟\`\n` +
                                    `> ◦  sʟᴏᴛ ᴍᴇᴅɪᴀ : *${activeAmSession.mediaInputs.length}/${target} terpasang*\n` +
                                    `> ◦  ᴀᴜᴅɪᴏ : ${activeAmSession.audioInput ? "Custom Audio" : "Bawaan Preset"}\n` +
                                    `\`⌞─────────────────⌟\`\n` +
                                    `Slot media sudah lengkap. Kirim audio/VN jika ingin ganti lagu, atau ketik *gas* untuk memilih resolusi & ekspor.`;
                                const fullBtn = await sendNativeQuickButtons(reze, m, {
                                    caption: fullMsg,
                                    buttons: [
                                        { id: `${prefix}jjam gas`, text: "Gas - Atur Resolusi & Ekspor" },
                                        { id: `${prefix}jjam batal`, text: "Batal" }
                                    ],
                                    fallbackText: fullMsg
                                });
                                markCcSentMsg(fullBtn);
                                return;
                            }

                            activeAmSession.mediaInputs.push(savedPath);
                            const count = activeAmSession.mediaInputs.length;

                            if (shortcut.matched) {
                                Object.assign(activeAmSession, shortcut.updates);
                            }

                            await reze.sendMessage(m.chat, { react: { text: "✅", key: m.key } });
                            if (activeAmSession.stage === "project") {
                                const pickerPayload = amBuildProjectPickerPayload(activeAmSession.analysis, {
                                    prefix,
                                    command: "jjam",
                                    headerNote: `Media tersimpan (${count} file)! Pilih rasio/project preset terlebih dahulu:`
                                });
                                const sentPicker = await sendNativeSingleSelect(reze, m, pickerPayload);
                                markCcSentMsg(sentPicker);
                                return;
                            }
                            if (shortcut.matched && shortcut.triggerExport) {
                                return await amSendExportSettingsMenu(activeAmSession);
                            }

                            const isComplete = count >= target;
                            const msgText = isComplete
                                ? `\`⌜ ᴊᴊᴀᴍ - ᴍᴇᴅɪᴀ ʟᴇɴɢᴋᴀᴘ ⌟\`\n` +
                                  `> ◦  ᴘʀᴇsᴇᴛ : *${activeAmSession.presetLabel || "AM"}*\n` +
                                  `> ◦  sʟᴏᴛ ᴍᴇᴅɪᴀ : *${count}/${target} terpasang*\n` +
                                  `> ◦  ᴀᴜᴅɪᴏ : ${activeAmSession.audioInput ? "Custom Audio" : "Bawaan Preset (kirim audio jika ingin ganti)"}\n` +
                                  `\`⌞─────────────────⌟\`\n` +
                                  `Kirim audio/VN sekarang jika ingin custom audio, atau ketik *gas* untuk memilih resolusi & pengaturan ekspor.`
                                : `\`⌜ ᴊᴊᴀᴍ - ᴍᴇᴅɪᴀ ᴅɪᴛᴇʀɪᴍᴀ ⌟\`\n` +
                                  `> ◦  ᴘʀᴇsᴇᴛ : *${activeAmSession.presetLabel || "AM"}*\n` +
                                  `> ◦  sʟᴏᴛ ᴍᴇᴅɪᴀ : *${count}/${target} terpasang*\n` +
                                  `\`⌞─────────────────⌟\`\n` +
                                  `Kirim *${target - count}* media lagi (dan audio jika perlu), lalu ketik *gas*.`;
                            const btnSent = await sendNativeQuickButtons(reze, m, {
                                caption: msgText,
                                buttons: [
                                    {
                                        id: `${prefix}jjam gas`,
                                        text: isComplete ? "Gas - Atur Resolusi & Ekspor" : `Gas (${count}/${target} Media)`
                                    },
                                    { id: `${prefix}jjam batal`, text: "Batal" }
                                ],
                                fallbackText: msgText
                            });
                            markCcSentMsg(btnSent);
                        } catch (err) {
                            await reze.sendMessage(m.chat, { react: { text: "❌", key: m.key } });
                            await Reply(`\`⌜ ᴊᴊᴀᴍ ᴇʀʀᴏʀ ⌟\`\n> ◦  ᴘᴇsᴀɴ : Gagal memproses media JJAM: ${extractCcApiErrMsg(err)}\n\`⌞─────────────────⌟\``);
                        }
                    })
                    .catch(() => {});
                return;
            }
        }
            return false;
        }

        async function run() {
            switch (command) {
            case "amadd": {
                if (!isRegistered(m.sender) && !isCreator) return Reply(global.mess.verifikasi);
                pruneAmRenderSessions();

                const sessKey = getCcSessionKey();
                const sess = global.__amRenderSessions?.get(sessKey);
                if (!sess) {
                    return Reply(
                        `\`⌜ ᴊᴊᴀᴍ - ᴀᴍᴀᴅᴅ ⌟\`\n> ◦  ɪɴғᴏ : Belum ada sesi JJAM aktif.\n> ◦  ᴍᴜʟᴀɪ : *${prefix}jjam <link_preset>*\n\`⌞─────────────────⌟\``
                    );
                }

                const addRaw = (text || "").trim();
                const addTokens = addRaw ? addRaw.split(/\s+/).filter(Boolean) : [];
                const firstTok = (addTokens[0] || "").toLowerCase();

                if (firstTok === "text" || firstTok === "teks") {
                    const rest = addRaw.slice(addTokens[0].length).trim();
                    if (!rest) {
                        return Reply(`\`⌜ ᴊᴊᴀᴍ - ᴀᴍᴀᴅᴅ ᴛᴇᴋs ⌟\`\n> ◦  ғᴏʀᴍᴀᴛ : *${prefix}amadd text 0=Teks Baru* atau *${prefix}amadd text Halo*\n\`⌞─────────────────⌟\``);
                    }
                    const eqIdx = rest.indexOf("=");
                    if (eqIdx > 0) {
                        sess.textEdits.push({
                            target: rest.slice(0, eqIdx).trim(),
                            value: rest.slice(eqIdx + 1).trim()
                        });
                    } else {
                        sess.textEdits.push({ target: null, value: rest });
                    }
                    sess.updatedAt = Date.now();
                    return Reply(`\`⌜ ᴊᴊᴀᴍ - ᴀᴍᴀᴅᴅ ᴛᴇᴋs ⌟\`\n> ◦  sᴛᴀᴛᴜs : Teks ditambahkan (${sess.textEdits.length} edit).\n> ◦  ʟᴀɴᴊᴜᴛ : Ketik *gas* untuk pengaturan ekspor.\n\`⌞─────────────────⌟\``);
                }

                if (firstTok === "audio" || firstTok === "sound" || firstTok === "lagu") {
                    const urlArg = addTokens[1] && /^https?:\/\//i.test(addTokens[1]) ? addTokens[1] : null;
                    if (urlArg) {
                        sess.audioInput = urlArg;
                        sess.audioEnabled = true;
                        sess.updatedAt = Date.now();
                        return Reply(`\`⌜ ᴊᴊᴀᴍ - ᴀᴍᴀᴅᴅ ᴀᴜᴅɪᴏ ⌟\`\n> ◦  sᴛᴀᴛᴜs : Audio URL dipasang ke sesi.\n> ◦  ʟᴀɴᴊᴜᴛ : Ketik *gas* untuk pengaturan ekspor.\n\`⌞─────────────────⌟\``);
                    }
                    const audMedia =
                        (await amExtractMsgMedia(m, ["audio", "video"])) ||
                        (m.quoted ? await amExtractMsgMedia(m.quoted, ["audio", "video"]) : null);
                    if (!audMedia) {
                        return Reply(`\`⌜ ᴊᴊᴀᴍ - ᴀᴍᴀᴅᴅ ᴀᴜᴅɪᴏ ⌟\`\n> ◦  ɪɴғᴏ : Kirim/reply audio, VN, atau video dengan caption *${prefix}amadd audio* (atau URL audio).\n\`⌞─────────────────⌟\``);
                    }
                    const savedAud = amSaveTempFile(
                        audMedia.buffer,
                        "am_aud",
                        amMimeToExt(audMedia.mime, audMedia.kind === "video" ? "mp4" : "ogg")
                    );
                    sess.tempFiles.push(savedAud);
                    sess.audioInput = savedAud;
                    sess.audioEnabled = true;
                    sess.updatedAt = Date.now();
                    return Reply(`\`⌜ ᴊᴊᴀᴍ - ᴀᴍᴀᴅᴅ ᴀᴜᴅɪᴏ ⌟\`\n> ◦  sᴛᴀᴛᴜs : Audio custom dipasang\n> ◦  ᴍᴇᴅɪᴀ : ${sess.mediaInputs.length}/${sess.targetSlots} slot\n> ◦  ʟᴀɴᴊᴜᴛ : Ketik *gas* untuk pengaturan ekspor.\n\`⌞─────────────────⌟\``);
                }

                const addedPaths = [];
                for (const tok of addTokens) {
                    if (/^https?:\/\/.+/i.test(tok)) {
                        addedPaths.push(tok);
                    }
                }
                const mediaObj =
                    (await amExtractMsgMedia(m, ["image", "video"])) ||
                    (m.quoted ? await amExtractMsgMedia(m.quoted, ["image", "video"]) : null);
                if (mediaObj) {
                    const saved = amSaveTempFile(
                        mediaObj.buffer,
                        "am_add",
                        amMimeToExt(mediaObj.mime, mediaObj.kind === "video" ? "mp4" : "jpg")
                    );
                    sess.tempFiles.push(saved);
                    addedPaths.push(saved);
                }

                if (addedPaths.length === 0) {
                    return Reply(
                        `\`⌜ ᴊᴊᴀᴍ - ᴀᴍᴀᴅᴅ ⌟\`\n` +
                            `> ◦  ᴍᴇᴅɪᴀ : Kirim/reply foto/video dengan caption *${prefix}amadd*\n` +
                            `> ◦  ᴀᴜᴅɪᴏ : *${prefix}amadd audio*\n` +
                            `> ◦  ᴛᴇᴋs : *${prefix}amadd text 0=Teks Baru*\n` +
                            `\`⌞─────────────────⌟\``
                    );
                }

                sess.mediaInputs.push(...addedPaths);
                sess.updatedAt = Date.now();
                const count = sess.mediaInputs.length;
                const target = sess.targetSlots;

                await reze.sendMessage(m.chat, { react: { text: "✅", key: m.key } });
                const isComplete = count >= target;
                const msgText = isComplete
                    ? `\`⌜ ᴊᴊᴀᴍ - ᴍᴇᴅɪᴀ ʟᴇɴɢᴋᴀᴘ ⌟\`\n` +
                      `> ◦  ᴘʀᴇsᴇᴛ : *${sess.presetLabel}*\n` +
                      `> ◦  sʟᴏᴛ ᴍᴇᴅɪᴀ : *${count}/${target} terpasang*\n` +
                      `> ◦  ᴀᴜᴅɪᴏ : ${sess.audioInput ? "Custom Audio" : "Bawaan Preset (kirim audio jika ingin ganti)"}\n` +
                      `\`⌞─────────────────⌟\`\n` +
                      `Kirim audio dengan *${prefix}amadd audio* jika perlu, atau ketik *gas* untuk memilih resolusi & ekspor.`
                    : `\`⌜ ᴊᴊᴀᴍ - ᴍᴇᴅɪᴀ ᴅɪᴛᴀᴍʙᴀʜᴋᴀɴ ⌟\`\n` +
                      `> ◦  ᴘʀᴇsᴇᴛ : *${sess.presetLabel}*\n` +
                      `> ◦  sʟᴏᴛ ᴍᴇᴅɪᴀ : *${count}/${target} terpasang*\n` +
                      `\`⌞─────────────────⌟\`\n` +
                      `Kirim/reply *${target - count}* media lagi (dan audio jika perlu), lalu ketik *gas*.`;
                const btnSent = await sendNativeQuickButtons(reze, m, {
                    caption: msgText,
                    buttons: [
                        {
                            id: `${prefix}jjam gas`,
                            text: isComplete ? "Gas - Atur Resolusi & Ekspor" : `Gas (${count}/${target} Media)`
                        },
                        { id: `${prefix}jjam batal`, text: "Batal" }
                    ],
                    fallbackText: msgText
                });
                markCcSentMsg(btnSent);
            }
            break;

            case "jjam": {
                if (!isRegistered(m.sender) && !isCreator) return Reply(global.mess.verifikasi);
                pruneAmRenderSessions();

                const rawInput = (text || "").trim();
                const tokens = rawInput ? rawInput.split(/\s+/).filter(Boolean) : [];
                const subCmd = (tokens[0] || "").toLowerCase();
                const sessKey = getCcSessionKey();

                if (["cancel", "batal", "stop"].includes(subCmd)) {
                    let didSomething = false;
                    const activeJob = global.__amRenderActiveJobs?.get(sessKey);
                    if (activeJob?.am) {
                        try {
                            if (typeof activeJob.am.cancelRender === "function") activeJob.am.cancelRender();
                        } catch (_) {}
                        try {
                            await activeJob.am.close();
                        } catch (_) {}
                        global.__amRenderActiveJobs.delete(sessKey);
                        global.__amRenderBusy = false;
                        didSomething = true;
                    } else if (isCreator && global.__amRenderActiveJobs?.size > 0) {
                        for (const [k, job] of global.__amRenderActiveJobs.entries()) {
                            try {
                                if (typeof job?.am?.cancelRender === "function") job.am.cancelRender();
                            } catch (_) {}
                            try {
                                await job?.am?.close();
                            } catch (_) {}
                            global.__amRenderActiveJobs.delete(k);
                            didSomething = true;
                        }
                        global.__amRenderBusy = false;
                    } else if (isCreator && global.__amRenderBusy) {
                        global.__amRenderBusy = false;
                        didSomething = true;
                    }
                    if (global.__amRenderSessions?.has(sessKey)) {
                        const sess = global.__amRenderSessions.get(sessKey);
                        amCleanupFiles(sess?.tempFiles || []);
                        global.__amRenderSessions.delete(sessKey);
                        didSomething = true;
                    }
                    return Reply(
                        didSomething
                            ? "`⌜ ᴊᴊᴀᴍ ⌟`\n> ◦  sᴛᴀᴛᴜs : Render / sesi JJAM dibatalkan.\n`⌞─────────────────⌟`"
                            : "`⌜ ᴊᴊᴀᴍ ⌟`\n> ◦  sᴛᴀᴛᴜs : Tidak ada sesi atau render JJAM yang aktif.\n`⌞─────────────────⌟`"
                    );
                }

                if (subCmd === "set") {
                    const sess = global.__amRenderSessions?.get(sessKey);
                    if (!sess) {
                        return Reply(`\`⌜ ᴊᴊᴀᴍ ⌟\`\n> ◦  ɪɴғᴏ : Tidak ada sesi aktif. Mulai dengan *${prefix}jjam <preset_url>*\n\`⌞─────────────────⌟\``);
                    }
                    const field = (tokens[1] || "").toLowerCase();
                    const val = tokens.slice(2).join(" ").trim();
                    const valLow = val.toLowerCase();

                    if (field === "res" || field === "resolution") {
                        const num = parseInt(valLow, 10);
                        if (![360, 480, 540, 720, 1080].includes(num)) {
                            return Reply("`⌜ ᴊᴊᴀᴍ ⌟`\n> ◦  ᴇʀʀᴏʀ : Resolusi harus 360 / 480 / 540 / 720 / 1080\n`⌞─────────────────⌟`");
                        }
                        sess.resolution = num;
                        await amSendExportSettingsMenu(sess);
                        break;
                    }
                    if (field === "fps") {
                        const num = parseInt(valLow, 10);
                        if (![24, 30, 60].includes(num)) {
                            return Reply("`⌜ ᴊᴊᴀᴍ ⌟`\n> ◦  ᴇʀʀᴏʀ : FPS harus 24 / 30 / 60\n`⌞─────────────────⌟`");
                        }
                        sess.fps = num;
                        await amSendExportSettingsMenu(sess);
                        break;
                    }
                    if (field === "quality" || field === "q") {
                        if (!["low", "medium", "high"].includes(valLow)) {
                            return Reply("`⌜ ᴊᴊᴀᴍ ⌟`\n> ◦  ᴇʀʀᴏʀ : Kualitas harus low / medium / high\n`⌞─────────────────⌟`");
                        }
                        sess.quality = valLow;
                        await amSendExportSettingsMenu(sess);
                        break;
                    }
                    if (field === "audio" || field === "sound") {
                        sess.audioEnabled = !["off", "false", "0", "mute", "no"].includes(valLow);
                        await amSendExportSettingsMenu(sess);
                        break;
                    }
                    if (field === "project") {
                        const projects = sess.analysis?.projects || sess.info?.projects || [];
                        const match = amResolveProjectChoice(projects, val);
                        if (match.ambiguous) {
                            const opts = match.matches
                                .map((p) => `*[${p.index}]* ${p.aspectRatio || "-"} (${p.width || "?"}x${p.height || "?"}) — ${p.title || p.name}`)
                                .join("\n> ◦  ");
                            return Reply(
                                `\`⌜ ᴊᴊᴀᴍ - ᴘɪʟɪʜ ɴᴏᴍᴏʀ ⌟\`\n> ◦  ɪɴғᴏ : Ada beberapa project cocok. Pilih nomor:\n> ◦  ${opts}\n\`⌞─────────────────⌟\``
                            );
                        }
                        if (!match.project && projects.length > 0) {
                            const avail = projects
                                .map((p, idx) => `[${idx}] ${p.aspectRatio || "-"} (${p.title || p.name})`)
                                .join(", ");
                            return Reply(
                                `\`⌜ ᴊᴊᴀᴍ - ᴘʀᴏᴊᴇᴄᴛ ᴛɪᴅᴀᴋ ᴅɪᴛᴇᴍᴜᴋᴀɴ ⌟\`\n> ◦  ᴘɪʟɪʜᴀɴ : ${avail}\n\`⌞─────────────────⌟\``
                            );
                        }
                        const picked = match.project ? match.project.name : val;
                        await reze.sendMessage(m.chat, { react: { text: "⏳", key: m.key } });
                        const newInfo = await amInspectPresetSource(sess.presetSource, picked, {
                            cachedProjects: sess.info?.projects
                        });
                        const newAnalysis = amAnalyzePreset(newInfo, sess.rawXml);
                        const repSlots = (newInfo.slots || []).filter((s) => s && s.isReplaceable !== false);
                        const slots = repSlots.length > 0 ? repSlots : newInfo.slots || [];
                        sess.projectName = picked;
                        sess.presetLabel = newInfo.state?.title || sess.presetLabel;
                        sess.info = newInfo;
                        sess.analysis = newAnalysis;
                        sess.targetSlots = slots.length;
                        sess.updatedAt = Date.now();
                        await reze.sendMessage(m.chat, { react: { text: "✅", key: m.key } });
                        if (sess.targetSlots === 0 || sess.mediaInputs.length >= sess.targetSlots) {
                            await amSendExportSettingsMenu(sess);
                        } else {
                            sess.stage = "media";
                            await amSendMediaCollectCard(
                                sess,
                                `Project & Rasio dipilih: *${newAnalysis.title || picked}* (*${newAnalysis.aspectRatio}* • ${newAnalysis.width}x${newAnalysis.height}).`
                            );
                        }
                        break;
                    }
                    await amSendExportSettingsMenu(sess);
                    break;
                }

                if (["project", "projects"].includes(subCmd)) {
                    const sess = global.__amRenderSessions?.get(sessKey);
                    if (!sess) {
                        return Reply(`\`⌜ ᴊᴊᴀᴍ ⌟\`\n> ◦  ɪɴғᴏ : Tidak ada sesi aktif. Mulai dengan *${prefix}jjam <preset_url>*\n\`⌞─────────────────⌟\``);
                    }
                    const projects = sess.info?.projects || [];
                    if (projects.length <= 1) {
                        return Reply(`\`⌜ ᴊᴊᴀᴍ ⌟\`\n> ◦  ɪɴғᴏ : Paket preset ini hanya memiliki 1 project.\n\`⌞─────────────────⌟\``);
                    }
                    sess.stage = "project";
                    const pickerPayload = amBuildProjectPickerPayload(sess.analysis, { prefix, command: "jjam" });
                    const sentPicker = await sendNativeSingleSelect(reze, m, pickerPayload);
                    markCcSentMsg(sentPicker);
                    break;
                }

                if (["setting", "settings", "atur", "config", "opsi"].includes(subCmd)) {
                    const sess = global.__amRenderSessions?.get(sessKey);
                    if (!sess) {
                        return Reply(`\`⌜ ᴊᴊᴀᴍ ⌟\`\n> ◦  ɪɴғᴏ : Tidak ada sesi aktif. Mulai dengan *${prefix}jjam <preset_url>*\n\`⌞─────────────────⌟\``);
                    }
                    await amSendExportSettingsMenu(sess);
                    break;
                }

                if (["export", "ekspor"].includes(subCmd)) {
                    const sess = global.__amRenderSessions?.get(sessKey);
                    if (!sess) {
                        return Reply(`\`⌜ ᴊᴊᴀᴍ ⌟\`\n> ◦  ɪɴғᴏ : Tidak ada sesi aktif. Mulai dengan *${prefix}jjam <preset_url>*\n\`⌞─────────────────⌟\``);
                    }
                    await amExecuteSessionRender(sessKey, sess);
                    break;
                }

                if (["gas", "render", "selesai", "done", "mulai"].includes(subCmd)) {
                    const sess = global.__amRenderSessions?.get(sessKey);
                    if (!sess) {
                        return Reply(
                            `\`⌜ ᴊᴊᴀᴍ ⌟\`\n> ◦  ɪɴғᴏ : Tidak ada sesi aktif. Mulai dengan *${prefix}jjam <preset_url>*\n\`⌞─────────────────⌟\``
                        );
                    }
                    const resOverride = tokens[1] && /^(360|480|540|720|1080)p?$/i.test(tokens[1])
                        ? parseInt(tokens[1], 10)
                        : null;
                    if (resOverride) sess.resolution = resOverride;
                    if (sess.stage === "export") {
                        await amExecuteSessionRender(sessKey, sess);
                    } else {
                        await amSendExportSettingsMenu(sess);
                    }
                    break;
                }

                const resolvePresetArg = async (candidateStr) => {
                    const clean = String(candidateStr || "").trim();
                    const argUrlMatch = clean.match(/https?:\/\/[^\s]+/i);
                    if (argUrlMatch) {
                        const u = argUrlMatch[0].replace(/[.,!?;:)\]]+$/, "");
                        return { source: u, label: u, rawXml: null };
                    }
                    const directXml = await amExtractMsgMedia(m, ["xml"]);
                    if (directXml) {
                        const xmlStr = directXml.buffer.toString("utf8");
                        return { source: xmlStr, label: "XML Attachment", rawXml: xmlStr };
                    }
                    if (m.quoted) {
                        const xmlMedia = await amExtractMsgMedia(m.quoted, ["xml"]);
                        if (xmlMedia) {
                            const xmlStr = xmlMedia.buffer.toString("utf8");
                            return { source: xmlStr, label: "XML Attachment", rawXml: xmlStr };
                        }
                        const qText = String(
                            m.quoted.text ||
                                m.quoted.caption ||
                                m.quoted.body ||
                                m.quoted.msg?.caption ||
                                m.quoted.msg?.text ||
                                ""
                        );
                        const qUrlMatch = qText.match(/https?:\/\/[^\s]+/i);
                        if (qUrlMatch) {
                            const u = qUrlMatch[0].replace(/[.,!?;:)\]]+$/, "");
                            return { source: u, label: u, rawXml: null };
                        }
                    }
                    return null;
                };

                if (!rawInput || /^(help|menu|\?)$/i.test(subCmd)) {
                    const hasDirectOrQuotedXml =
                        (await amExtractMsgMedia(m, ["xml"])) ||
                        (m.quoted ? await amExtractMsgMedia(m.quoted, ["xml"]) : null);
                    const quotedUrlStr = m.quoted
                        ? String(
                              m.quoted.text ||
                                  m.quoted.caption ||
                                  m.quoted.body ||
                                  m.quoted.msg?.caption ||
                                  ""
                          ).match(/https?:\/\/[^\s]+/i)
                        : null;
                    if (!hasDirectOrQuotedXml && (!quotedUrlStr || /^(help|menu|\?)$/i.test(subCmd))) {
                        const existing = global.__amRenderSessions?.get(sessKey);
                        if (existing && !existing.rendering) {
                            if (existing.stage === "export") {
                                await amSendExportSettingsMenu(existing);
                            } else if (existing.stage === "project") {
                                const pickerPayload = amBuildProjectPickerPayload(existing.analysis, { prefix, command: "jjam" });
                                const sentPicker = await sendNativeSingleSelect(reze, m, pickerPayload);
                                markCcSentMsg(sentPicker);
                            } else {
                                await amSendMediaCollectCard(existing);
                            }
                            break;
                        }

                        return Reply(
                            `\`⌜ ᴊᴊᴀᴍ - ᴀᴜᴛᴏ ᴀᴍ ᴘʀᴇsᴇᴛ ⌟\`\n` +
                                `> ◦  ᴇɴɢɪɴᴇ : am-render (Node GLES + FFmpeg)\n` +
                                `\`⌞─────────────────⌟\`\n\n` +
                                `\`⌜ ᴍᴏᴅᴇ ᴄʜᴇᴄᴋᴇʀ & ᴘʀᴇᴠɪᴇᴡ ⌟\`\n` +
                                `> ◦  *${prefix}jjam check <preset>* — cek info lengkap (slot foto, CC/coloring, audio, teks, font, efek)\n` +
                                `> ◦  *${prefix}jjam frame <preset> [ms]* — preview 1 frame PNG\n` +
                                `\`⌞─────────────────⌟\`\n\n` +
                                `\`⌜ ᴍᴏᴅᴇ ʀᴇɴᴅᴇʀ ɪɴᴛᴇʀᴀᴋᴛɪғ ⌟\`\n` +
                                `> ◦  *${prefix}jjam <preset> [480|540|720|1080]* — mulai sesi (lalu kirim foto / *${prefix}amadd*)\n` +
                                `> ◦  *${prefix}amadd* — tambah foto/video/audio (*${prefix}amadd audio*)\n` +
                                `> ◦  *${prefix}amadd text 0=Teks* — ubah layer teks\n` +
                                `> ◦  *${prefix}jjam setting* / *${prefix}jjam export* / *${prefix}jjam batal*\n` +
                                `\`⌞─────────────────⌟\`\n\n` +
                                `\`⌜ ᴍᴏᴅᴇ ᴘɪᴘᴇ (ʟᴀɴɢsᴜɴɢ) ⌟\`\n` +
                                `> ◦  *${prefix}jjam <preset>|<project>|<media>|<audio>|<res>|<fps>|<quality>|<texts>*\n` +
                                `> ◦  Contoh : ${prefix}jjam https://alight.link/...|-|url1,url2|-|540|30|high\n` +
                                `> ◦  Tips : Bisa reply/kirim file *.xml* atau reply foto langsung\n` +
                                `\`⌞─────────────────⌟\`\n\n` +
                                `_Creator: rnzdzy - since 2024-2026_`
                        );
                    }
                }

                if (["check", "cek", "info", "checker", "cheker"].includes(subCmd)) {
                    const rawCheckArgs = rawInput.slice(tokens[0].length).trim();
                    let checkUrlPart = rawCheckArgs;
                    let checkProject = null;
                    if (rawCheckArgs.includes("|")) {
                        const cParts = rawCheckArgs.split("|").map((s) => s.trim());
                        checkUrlPart = cParts[0] || "";
                        checkProject = cParts[1] && cParts[1] !== "-" ? cParts[1] : null;
                    } else if (tokens.length >= 3 && /^https?:\/\//i.test(tokens[1])) {
                        checkUrlPart = tokens[1];
                        checkProject = tokens.slice(2).join(" ").trim() || null;
                    }

                    const resolved = await resolvePresetArg(checkUrlPart);
                    if (!resolved) {
                        return Reply(
                            `\`⌜ ᴊᴊᴀᴍ ᴄʜᴇᴄᴋᴇʀ ⌟\`\n> ◦  ᴇʀʀᴏʀ : Masukkan URL preset AM/XML atau reply/kirim file *.xml*\n> ◦  ᴄᴏɴᴛᴏʜ : *${prefix}jjam check https://alight.link/...*\n\`⌞─────────────────⌟\``
                        );
                    }

                    await reze.sendMessage(m.chat, { react: { text: "🔎", key: m.key } });
                    const waitMsg = await reze.sendMessage(
                        m.chat,
                        {
                            text: `\`⌜ ᴊᴊᴀᴍ ᴄʜᴇᴄᴋᴇʀ ⌟\`\n> ◦  sᴛᴀᴛᴜs : Memuat & menganalisa preset...\n\`⌞─────────────────⌟\``
                        },
                        { quoted: m }
                    );

                    try {
                        const info = await amInspectPresetSource(resolved.source, checkProject);
                        const analysis = amAnalyzePreset(info, resolved.rawXml);
                        const urlHint = /^https?:\/\//i.test(resolved.label) ? resolved.label : "<reply_xml>";
                        const tek = amFormatCheckerReport(analysis, {
                            prefix,
                            command: "jjam",
                            presetHint: urlHint
                        });

                        let sentReport = false;
                        if (waitMsg?.key) {
                            try {
                                await reze.sendMessage(m.chat, { text: tek, edit: waitMsg.key });
                                sentReport = true;
                            } catch (_) {}
                        }
                        if (!sentReport) {
                            await reze.sendMessage(m.chat, { text: tek }, { quoted: m });
                        }

                        if (/^https?:\/\//i.test(resolved.label)) {
                            await sendNativeQuickButtons(reze, m, {
                                caption: `\`⌜ ᴊᴊᴀᴍ ᴀᴋsɪ ⌟\`\n> ◦  ᴘʀᴇsᴇᴛ : *${analysis.title || "AM"}*\n\`⌞─────────────────⌟\``,
                                buttons: [
                                    { id: `${prefix}jjam pakai ${resolved.label}`, text: "Pakai Preset Ini" },
                                    { id: `${prefix}jjam frame ${resolved.label}`, text: "Preview Frame" }
                                ],
                                fallbackText: `Ketik *${prefix}jjam ${resolved.label}* untuk mulai render.`
                            });
                        }
                        await reze.sendMessage(m.chat, { react: { text: "✅", key: m.key } });
                    } catch (err) {
                        await reze.sendMessage(m.chat, { react: { text: "❌", key: m.key } });
                        const errMsg = amFormatRenderError(err);
                        let editedErr = false;
                        if (waitMsg?.key) {
                            try {
                                await reze.sendMessage(m.chat, {
                                    text: `\`⌜ ᴊᴊᴀᴍ ᴇʀʀᴏʀ ⌟\`\n> ◦  ᴘᴇsᴀɴ : ${errMsg}\n\`⌞─────────────────⌟\``,
                                    edit: waitMsg.key
                                });
                                editedErr = true;
                            } catch (_) {}
                        }
                        if (!editedErr) {
                            await Reply(`\`⌜ ᴊᴊᴀᴍ ᴇʀʀᴏʀ ⌟\`\n> ◦  ᴘᴇsᴀɴ : ${errMsg}\n\`⌞─────────────────⌟\``);
                        }
                    }
                    break;
                }

                if (subCmd === "frame" || subCmd === "preview") {
                    const arg1 = tokens[1] || "";
                    const isArg1Time = /^\d+$/.test(arg1);
                    const targetArg = isArg1Time ? "" : arg1;
                    const timeMsArg = isArg1Time ? Number(arg1) || 0 : Number(tokens[2]) || 0;
                    const resolved = await resolvePresetArg(targetArg);
                    if (!resolved) {
                        return Reply(`\`⌜ ᴊᴊᴀᴍ ғʀᴀᴍᴇ ⌟\`\n> ◦  ғᴏʀᴍᴀᴛ : *${prefix}jjam frame <preset_url> [timeMs]* atau reply XML.\n\`⌞─────────────────⌟\``);
                    }
                    await reze.sendMessage(m.chat, { react: { text: "⏳", key: m.key } });
                    const am = amCreateInstance();
                    try {
                        await amLoadPresetWithRetry(am, resolved.source);
                        const frame = await am.renderFrame({ timeMs: timeMsArg, resolution: 720 });
                        await reze.sendMessage(
                            m.chat,
                            {
                                image: frame.buffer,
                                caption:
                                    `\`⌜ ᴊᴊᴀᴍ ᴘʀᴇᴠɪᴇᴡ ғʀᴀᴍᴇ ⌟\`\n` +
                                    `> ◦  ᴡᴀᴋᴛᴜ : ${timeMsArg}ms\n` +
                                    `> ◦  ᴅɪᴍᴇɴsɪ : ${frame.width}x${frame.height}\n` +
                                    `\`⌞─────────────────⌟\`\n\n` +
                                    `_Creator: rnzdzy - since 2024-2026_`
                            },
                            { quoted: m }
                        );
                        await reze.sendMessage(m.chat, { react: { text: "✅", key: m.key } });
                    } catch (err) {
                        await reze.sendMessage(m.chat, { react: { text: "❌", key: m.key } });
                        Reply(`\`⌜ ᴊᴊᴀᴍ ᴇʀʀᴏʀ ⌟\`\n> ◦  ᴘᴇsᴀɴ : Gagal render frame: ${amFormatRenderError(err)}\n\`⌞─────────────────⌟\``);
                    } finally {
                        await am.close().catch(() => {});
                    }
                    break;
                }

                if (rawInput.includes("|")) {
                    const parts = rawInput.split("|").map((s) => s.trim());
                    const resolved = await resolvePresetArg(parts[0] === "-" ? "" : parts[0]);
                    if (!resolved) {
                        return Reply(`\`⌜ ᴊᴊᴀᴍ ⌟\`\n> ◦  ᴇʀʀᴏʀ : Preset URL tidak valid atau XML tidak ditemukan.\n\`⌞─────────────────⌟\``);
                    }

                    const projectName = parts[1] && parts[1] !== "-" && parts[1] !== "" ? parts[1] : null;
                    let mediaInputs =
                        parts[2] && parts[2] !== "-" && parts[2] !== ""
                            ? parts[2]
                                  .split(",")
                                  .map((s) => s.trim())
                                  .filter((u) => u && u !== "(reply)")
                            : [];
                    const audioArg = parts[3] && parts[3] !== "-" && parts[3] !== "" ? parts[3] : null;
                    const audioEnabled = !/^(noaudio|no-audio|false|off|0)$/i.test(String(audioArg || ""));
                    const resolution = parseInt(parts[4], 10) || 540;
                    const fps = parseInt(parts[5], 10) || 30;
                    const quality = (parts[6] || "high").toLowerCase();
                    const textRaw = parts[7] && parts[7] !== "-" ? parts[7] : "";

                    if (![360, 480, 540, 720, 1080].includes(resolution)) {
                        return Reply("`⌜ ᴊᴊᴀᴍ ⌟`\n> ◦  ᴇʀʀᴏʀ : Resolusi harus 360 / 480 / 540 / 720 / 1080\n`⌞─────────────────⌟`");
                    }
                    if (![24, 30, 60].includes(fps)) {
                        return Reply("`⌜ ᴊᴊᴀᴍ ⌟`\n> ◦  ᴇʀʀᴏʀ : FPS harus 24 / 30 / 60\n`⌞─────────────────⌟`");
                    }
                    if (!["low", "medium", "high"].includes(quality)) {
                        return Reply("`⌜ ᴊᴊᴀᴍ ⌟`\n> ◦  ᴇʀʀᴏʀ : Quality harus low / medium / high\n`⌞─────────────────⌟`");
                    }

                    const textEdits = textRaw
                        ? textRaw
                              .split(";")
                              .map((seg) => seg.trim())
                              .filter(Boolean)
                              .map((seg) => {
                                  const eqIdx = seg.indexOf("=");
                                  if (eqIdx > 0) {
                                      return { target: seg.slice(0, eqIdx).trim(), value: seg.slice(eqIdx + 1).trim() };
                                  }
                                  return { target: null, value: seg };
                              })
                        : [];

                    const cleanupFiles = [];
                    const attached =
                        (await amExtractMsgMedia(m, ["image", "video"])) ||
                        (m.quoted ? await amExtractMsgMedia(m.quoted, ["image", "video"]) : null);
                    if (attached) {
                        const tmpMedia = amSaveTempFile(
                            attached.buffer,
                            "am_pipe",
                            amMimeToExt(attached.mime, attached.kind === "video" ? "mp4" : "jpg")
                        );
                        cleanupFiles.push(tmpMedia);
                        mediaInputs = [tmpMedia, ...mediaInputs];
                    }

                    let audioInput = audioArg && audioEnabled ? audioArg : null;
                    if (audioArg === "(reply)" && m.quoted) {
                        const qAud = await amExtractMsgMedia(m.quoted, ["audio", "video"]);
                        if (qAud) {
                            const tmpAud = amSaveTempFile(
                                qAud.buffer,
                                "am_aud",
                                amMimeToExt(qAud.mime, qAud.kind === "video" ? "mp4" : "ogg")
                            );
                            cleanupFiles.push(tmpAud);
                            audioInput = tmpAud;
                        } else {
                            audioInput = null;
                        }
                    }

                    await amRunRenderFlow({
                        presetSource: resolved.source,
                        presetLabel: resolved.label,
                        projectName,
                        mediaInputs,
                        audioInput,
                        textEdits,
                        resolution,
                        fps,
                        quality,
                        audioEnabled,
                        cleanupFiles
                    });
                    break;
                }

                const isForceUse = subCmd === "pakai" || subCmd === "use";
                const rawSimpleTokens = isForceUse ? tokens.slice(1) : tokens;
                const parsedFlags = amParseSimpleFlags(rawSimpleTokens);
                const presetCandidate = parsedFlags.cleanTokens.join(" ").trim();
                const resolved = await resolvePresetArg(presetCandidate);
                if (!resolved) {
                    return Reply(
                        `\`⌜ ᴊᴊᴀᴍ ⌟\`\n> ◦  ᴇʀʀᴏʀ : Preset tidak valid.\n> ◦  ᴄᴏɴᴛᴏʜ : *${prefix}jjam https://alight.link/...* atau reply/kirim file *.xml*\n\`⌞─────────────────⌟\``
                    );
                }

                const initialMedia = [];
                let initialAudio = null;
                const directMedia = await amExtractMsgMedia(m, ["image", "video"]);
                if (directMedia) {
                    initialMedia.push(
                        amSaveTempFile(
                            directMedia.buffer,
                            "am_init",
                            amMimeToExt(directMedia.mime, directMedia.kind === "video" ? "mp4" : "jpg")
                        )
                    );
                } else if (m.quoted) {
                    const quotedMedia = await amExtractMsgMedia(m.quoted, ["image", "video", "audio"]);
                    if (quotedMedia) {
                        const savedInit = amSaveTempFile(
                            quotedMedia.buffer,
                            "am_init",
                            amMimeToExt(
                                quotedMedia.mime,
                                quotedMedia.kind === "audio" ? "ogg" : quotedMedia.kind === "video" ? "mp4" : "jpg"
                            )
                        );
                        if (quotedMedia.kind === "audio") {
                            initialAudio = savedInit;
                        } else {
                            initialMedia.push(savedInit);
                        }
                    }
                }

                try {
                    await amStartInteractiveSession(resolved.source, resolved.label, {
                        projectName: parsedFlags.projectName,
                        initialMedia,
                        initialAudio,
                        resolution: parsedFlags.resolution,
                        fps: parsedFlags.fps,
                        quality: parsedFlags.quality,
                        audioEnabled: parsedFlags.audioEnabled,
                        autoExport: parsedFlags.autoExport
                    });
                } catch (err) {
                    amCleanupFiles(initialAudio ? [...initialMedia, initialAudio] : initialMedia);
                    await reze.sendMessage(m.chat, { react: { text: "❌", key: m.key } });
                    Reply(`\`⌜ ᴊᴊᴀᴍ ᴇʀʀᴏʀ ⌟\`\n> ◦  ᴘᴇsᴀɴ : Gagal memuat preset: ${amFormatRenderError(err)}\n\`⌞─────────────────⌟\``);
                }
            }
            break;

            }
        }

        return { run, intercept: async () => (await intercept()) !== false };
};

export default _exports
export { _exports as 'module.exports' }
