import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import _m83 from 'node:events'
const { EventEmitter } = _m83
import os from 'node:os'
import * as _m84 from '@zapo-js/voip'
const { voipPlugin, EndCallReason, CallState } = _m84
import * as _m85 from 'zapo-js/protocol'
const { parseSignalAddressFromJid, toUserJid, normalizeDeviceJid } = _m85

const VOIP_AUDIO_BITRATE = Math.max(16000, Math.min(48000, Number(process.env.VOIP_AUDIO_BITRATE || 32000)));
const VOIP_AUDIO_COMPLEXITY = Math.max(5, Math.min(10, Number(process.env.VOIP_AUDIO_COMPLEXITY || 8)));
const MAX_OFFER_PARTICIPANTS = Math.max(2, Math.min(8, Number(process.env.VOIP_MAX_OFFER_PARTICIPANTS || 6)));
const VOICE_CHAT_OFFER_COOLDOWN_MS = 10_000;
const VOICE_CHAT_REFUSAL_COOLDOWN_MS = 45_000;

function installHighResAudioCodecTuning() {
    if (global.__voipHighResCodecInstalled) return;
    try {
        const { WaCallMediaPlane } = require('@zapo-js/voip-media');
        if (!WaCallMediaPlane?.prototype || typeof WaCallMediaPlane.prototype.loadCodec !== 'function') return;

        const origLoadCodec = WaCallMediaPlane.prototype.loadCodec;
        WaCallMediaPlane.prototype.loadCodec = async function patchedLoadCodec() {
            await origLoadCodec.call(this);
            const enc = this.codec?.encoder?.encoder;
            if (enc) {
                try { enc.setBitrate(VOIP_AUDIO_BITRATE); } catch {}
                try { enc.setComplexity(VOIP_AUDIO_COMPLEXITY); } catch {}
                try { enc.setSignal(-1000); } catch {}
                try { enc.encoderCtl(4000, 2049); } catch {}
                try { enc.setVbr(true); } catch {}
                try { enc.setVbrConstraint(false); } catch {}
                try { enc.setMaxBandwidth(1103); } catch {}
                try { enc.setDtx(false); } catch {}
                try { enc.encoderCtl(4052, 20); } catch {}
                try { enc.setFec(true); } catch {}
                try { enc.setPacketLossPercent(2); } catch {}
            }
        };
        global.__voipHighResCodecInstalled = true;
    } catch (err) {
        console.warn('[VOIP] High-res MLow codec tuning skipped:', err?.message || err);
    }
}

installHighResAudioCodecTuning();

function hasPublicIpv6() {
    if (process.env.VOIP_FORCE_IPV6 === '1') return true;
    try {
        const nets = os.networkInterfaces();
        for (const list of Object.values(nets)) {
            for (const info of list || []) {
                if (info.family === 'IPv6' && !info.internal && !String(info.address || '').startsWith('fe80:')) {
                    return true;
                }
            }
        }
    } catch {}
    return false;
}

const HOST_SUPPORTS_IPV6 = hasPublicIpv6();

function sanitizeRelayEndpointsInNode(node, depth = 0) {
    if (HOST_SUPPORTS_IPV6 || !node || typeof node !== 'object' || depth > 8) return;
    if (!Array.isArray(node.content)) return;
    if (node.tag === 'relay' || node.tag === 'relays') {
        const nextContent = [];
        for (const child of node.content) {
            if (!child || typeof child !== 'object') {
                nextContent.push(child);
                continue;
            }
            if ((child.tag === 'te' || child.tag === 'te2') && child.content instanceof Uint8Array) {
                const len = child.content.byteLength;
                if (len === 24) {
                    child.content = child.content.subarray(0, 6);
                    nextContent.push(child);
                } else if (len === 18) {
                    continue;
                } else {
                    nextContent.push(child);
                }
            } else {
                sanitizeRelayEndpointsInNode(child, depth + 1);
                nextContent.push(child);
            }
        }
        node.content = nextContent;
        return;
    }
    for (const child of node.content) {
        sanitizeRelayEndpointsInNode(child, depth + 1);
    }
}

const RECEIPT_CALL_TAGS = new Set([
    'offer',
    'accept',
    'preaccept',
    'terminate',
    'transport',
    'relaylatency',
    'mute_v2'
]);

function toUint8(val) {
    if (!val) return undefined;
    if (val instanceof Uint8Array) return val;
    if (Buffer.isBuffer(val)) return new Uint8Array(val.buffer, val.byteOffset, val.byteLength);
    if (val.type === 'Buffer' && Array.isArray(val.data)) return new Uint8Array(val.data);
    if (ArrayBuffer.isView(val)) return new Uint8Array(val.buffer, val.byteOffset, val.byteLength);
    return undefined;
}

function addressToJid(address) {
    const dev = Number(address?.device || 0);
    return dev > 0
        ? `${address.user}:${dev}@${address.server}`
        : `${address.user}@${address.server}`;
}

function safeUserJid(jid) {
    try {
        return toUserJid(String(jid));
    } catch {
        return String(jid || '').replace(/:\d+(?=@)/, '');
    }
}

function createVoipLogger(scope = '@zapo-js/voip', debugEnabled = process.env.VOIP_DEBUG === '1') {
    const emit = (level, msg, meta) => {
        if (level === 'trace') return;
        if ((level === 'debug' || level === 'info') && !debugEnabled) return;
        const prefix = `[VOIP:${scope}]`;
        if (level === 'error') {
            console.error(prefix, msg, meta || '');
        } else if (level === 'warn') {
            console.warn(prefix, msg, meta || '');
        } else {
            console.log(prefix, msg, meta || '');
        }
    };
    return {
        trace: (msg, meta) => emit('trace', msg, meta),
        debug: (msg, meta) => emit('debug', msg, meta),
        info: (msg, meta) => emit('info', msg, meta),
        warn: (msg, meta) => emit('warn', msg, meta),
        error: (msg, meta) => emit('error', msg, meta),
        child: (bindings = {}) => {
            const sub = bindings.component || bindings.scope || bindings.callId || scope;
            return createVoipLogger(`${scope}:${sub}`, debugEnabled);
        }
    };
}

function isCallReceiptNode(node) {
    if (!node || node.tag !== 'receipt') return false;
    const inner = Array.isArray(node.content) ? node.content[0] : null;
    return !!(inner && RECEIPT_CALL_TAGS.has(inner.tag));
}

function unwrapMessageContent(rawMsg) {
    let cur = rawMsg;
    for (let i = 0; i < 6 && cur && typeof cur === 'object'; i++) {
        const next =
            cur.ephemeralMessage?.message ||
            cur.viewOnceMessage?.message ||
            cur.viewOnceMessageV2?.message ||
            cur.viewOnceMessageV2Extension?.message ||
            cur.documentWithCaptionMessage?.message ||
            cur.editedMessage?.message ||
            cur.deviceSentMessage?.message;
        if (!next) break;
        cur = next;
    }
    return cur;
}

const CALL_NOTIFICATION_REGEX = /call|voice|bcall|voip|audio_chat|rtc|lobby|linked_group|scheduled_call|comms|summary|reminder/i;
const VOICE_CHAT_HINT_REGEX = /bcall|voice_chat|voicechat|audio_chat|lightweight|linked_group|reminder|comms/i;
const CALL_STUB_TYPES = new Set([45, 46, 162, 181, 184]);
const ROUTINE_NOTIFICATION_TYPES = new Set([
    'encrypt',
    'devices',
    'server_sync',
    'picture',
    'mediaretry',
    'newsletter',
    'privacy_token',
    'account_sync',
    'link_code_companion_reg'
]);
const STANDARD_GP2_CHILD_TAGS = new Set([
    'create', 'ephemeral', 'not_ephemeral', 'modify', 'promote', 'demote',
    'remove', 'add', 'leave', 'subject', 'description', 'announcement',
    'not_announcement', 'locked', 'unlocked', 'invite', 'member_add_mode',
    'membership_approval_mode', 'created_membership_requests', 'revoked_membership_requests'
]);
const NON_JOINABLE_END_REASONS = new Set([
    EndCallReason.GroupCallEnded,
    EndCallReason.Failed,
    'setup_failed',
    'group_call_ended',
    'failed'
]);

function walkBinaryNodes(node, visitor, depth = 0) {
    if (!node || typeof node !== 'object' || depth > 8) return;
    visitor(node, depth);
    if (Array.isArray(node.content)) {
        for (const child of node.content) {
            walkBinaryNodes(child, visitor, depth + 1);
        }
    }
}

function tryInspectJsonValue(obj, meta, depth = 0) {
    if (!obj || typeof obj !== 'object' || depth > 5) return;
    if (Array.isArray(obj)) {
        for (const item of obj) tryInspectJsonValue(item, meta, depth + 1);
        return;
    }
    for (const [k, v] of Object.entries(obj)) {
        const keyLower = k.toLowerCase();
        if (CALL_NOTIFICATION_REGEX.test(keyLower)) meta.matchedTags.push(k);
        if (VOICE_CHAT_HINT_REGEX.test(keyLower)) meta.isVoiceChat = true;
        if ((keyLower === 'callid' || keyLower === 'call_id' || keyLower === 'call-id' || keyLower === 'sessionid' || keyLower === 'session_id') && typeof v === 'string' && v && !meta.callId) {
            meta.callId = v;
        }
        if ((keyLower === 'callcreator' || keyLower === 'call_creator' || keyLower === 'call-creator' || keyLower === 'creator' || keyLower === 'creator_jid') && typeof v === 'string' && v && !meta.callCreator) {
            meta.callCreator = v;
        }
        if ((keyLower === 'groupjid' || keyLower === 'group_jid' || keyLower === 'group-jid' || keyLower === 'chat_jid' || keyLower === 'jid') && typeof v === 'string' && v.endsWith('@g.us') && !meta.groupJid) {
            meta.groupJid = v;
        }
        if (typeof v === 'string') {
            if (VOICE_CHAT_HINT_REGEX.test(v)) meta.isVoiceChat = true;
            if (/group_call_ended|ended/i.test(v) && /state|status|reason|event/i.test(keyLower)) {
                meta.isEnded = true;
            }
        } else if (v && typeof v === 'object') {
            tryInspectJsonValue(v, meta, depth + 1);
        }
    }
}

function extractCallMetadataFromNode(frame) {
    const meta = {
        matchedTags: [],
        callId: '',
        callCreator: '',
        groupJid: '',
        isVideo: false,
        isVoiceChat: false,
        isEnded: false,
        lightweightKey: '',
        participant: ''
    };
    if (!frame || typeof frame !== 'object') return meta;

    const rootFrom = String(frame?.attrs?.from || '');
    const rootType = String(frame?.attrs?.type || '');
    const rootXmlns = String(frame?.attrs?.xmlns || '');
    const rootParticipant = String(frame?.attrs?.participant || '');
    if (rootFrom.endsWith('@g.us')) meta.groupJid = rootFrom;
    if (rootParticipant) meta.participant = rootParticipant;
    if (CALL_NOTIFICATION_REGEX.test(rootType) || CALL_NOTIFICATION_REGEX.test(rootXmlns)) {
        meta.matchedTags.push(rootType || rootXmlns);
    }
    if (VOICE_CHAT_HINT_REGEX.test(`${rootType}:${rootXmlns}`)) {
        meta.isVoiceChat = true;
    }

    walkBinaryNodes(frame, (node) => {
        const tag = String(node.tag || '');
        const attrs = node.attrs || {};
        if (tag && CALL_NOTIFICATION_REGEX.test(tag)) {
            meta.matchedTags.push(tag);
        }
        if (VOICE_CHAT_HINT_REGEX.test(tag)) {
            meta.isVoiceChat = true;
        }
        if (attrs.op_name && CALL_NOTIFICATION_REGEX.test(String(attrs.op_name))) {
            meta.matchedTags.push(String(attrs.op_name));
            if (VOICE_CHAT_HINT_REGEX.test(String(attrs.op_name))) meta.isVoiceChat = true;
        }
        const cid = attrs['call-id'] || attrs.call_id || attrs.callId || attrs.session_id || attrs.sessionId || '';
        if (cid && !meta.callId) meta.callId = String(cid);

        const creator = attrs['call-creator'] || attrs.call_creator || attrs.callCreator || attrs.creator || attrs.creator_jid || '';
        if (creator && !meta.callCreator) meta.callCreator = String(creator);

        const gjid = attrs['group-jid'] || attrs.group_jid || attrs.groupJid || '';
        if (gjid && String(gjid).endsWith('@g.us') && !meta.groupJid) meta.groupJid = String(gjid);

        if (attrs.lightweight_key || attrs['lightweight-key'] || attrs.lightweight === '1' || attrs.is_lightweight === '1' || attrs.is_lightweight === 'true') {
            meta.isVoiceChat = true;
            if (!meta.lightweightKey) {
                meta.lightweightKey = String(attrs.lightweight_key || attrs['lightweight-key'] || '1');
            }
        }
        if (tag === 'video' || attrs.media === 'video' || attrs.media_type === 'video' || attrs.is_video === 'true' || attrs.is_video === '1') {
            meta.isVideo = true;
        }
        if (
            attrs.reason === 'group_call_ended' ||
            attrs.action === 'end' ||
            tag === 'bcall_end' ||
            (tag === 'terminate' && attrs.reason === 'group_call_ended')
        ) {
            meta.isEnded = true;
        }
        if ((typeof node.content === 'string' || node.content instanceof Uint8Array || Buffer.isBuffer(node.content))) {
            const len = typeof node.content === 'string' ? node.content.length : node.content.byteLength;
            if (len > 2 && len <= 16384) {
                const txt = typeof node.content === 'string' ? node.content : Buffer.from(node.content).toString('utf8');
                const trimmed = txt.trim();
                if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
                    try {
                        tryInspectJsonValue(JSON.parse(trimmed), meta);
                    } catch {}
                } else if (CALL_NOTIFICATION_REGEX.test(trimmed)) {
                    meta.matchedTags.push(`text:${tag || 'payload'}`);
                }
            }
        }
    });

    if (!meta.callCreator && meta.participant) {
        meta.callCreator = meta.participant;
    }
    if (!meta.callCreator && rootFrom && !rootFrom.endsWith('@g.us') && !rootFrom.endsWith('@call')) {
        meta.callCreator = rootFrom;
    }
    return meta;
}

class BaileysVoipBridge extends EventEmitter {
    constructor(sock, options = {}) {
        super();
        this.setMaxListeners(50);
        this.sock = sock;
        this.options = options;
        this.logger = createVoipLogger('bridge', !!options.debug);
        this.clientEmitter = new EventEmitter();
        this.clientEmitter.setMaxListeners(50);
        this.incomingHandlers = {
            call: [],
            ack: [],
            receipt: []
        };
        this.stanzaQueue = Promise.resolve();
        this.groupCallRecords = new Map();
        this.callIdToGroup = new Map();
        this.voiceChatRecords = new Map();
        this.lastAckErrorByCallId = new Map();
        this.conflictedCallIds = new Map();
        this.deviceSyncCache = new Map();
        this.lastOfferAttemptByGroup = new Map();
        this._pendingVoiceChatOffer = null;
        this.disposed = false;
        this._origWsEmit = null;

        this.ctx = this._buildPluginContext();
        this.voip = voipPlugin({
            maxConcurrentCalls: options.maxConcurrentCalls ?? 8,
            participantAudio: false,
            ...options.voipOptions
        }).setup(this.ctx);

        this._wireEvents();
        this._attachWebSocket();
        this._attachMessageWatcher();
        this.ctx.deps.authClient.getCurrentCredentials();
    }

    _buildPluginContext() {
        const sock = this.sock;
        const logger = this.logger;

        const deps = {
            lowLevelCoordinator: {
                sendNode: async (node) => {
                    if (this.disposed || !sock || typeof sock.sendNode !== 'function') {
                        throw new Error('WhatsApp socket is not connected');
                    }
                    await sock.sendNode(node);
                }
            },
            authClient: {
                getCurrentCredentials: () => {
                    const me = sock.authState?.creds?.me || sock.user || {};
                    const acc = sock.authState?.creds?.account;
                    const signedIdentity = acc
                        ? {
                              details: toUint8(acc.details),
                              accountSignatureKey: toUint8(acc.accountSignatureKey),
                              accountSignature: toUint8(acc.accountSignature),
                              deviceSignature: toUint8(acc.deviceSignature)
                          }
                        : undefined;
                    return {
                        meJid: me.id || me.jid || '',
                        meLid: me.lid || '',
                        signedIdentity
                    };
                }
            },
            isMobilePrimary: () => false,
            signalDeviceSync: {
                queryLidsByPhoneJids: async (jids) => {
                    const results = [];
                    for (const jid of jids || []) {
                        const lidJid = await this.resolveLidJid(jid);
                        results.push({ jid, lidJid: lidJid || undefined });
                    }
                    return results;
                },
                syncDeviceList: async (jids) => {
                    const inputList = Array.from(new Set((jids || []).filter(Boolean))).slice(0, MAX_OFFER_PARTICIPANTS + 2);
                    if (!inputList.length) return [];
                    const now = Date.now();
                    const toFetch = [];
                    const cachedByUser = new Map();
                    for (const jid of inputList) {
                        const bare = safeUserJid(jid);
                        const hit = this.deviceSyncCache.get(bare);
                        if (hit && hit.expiresAt > now) {
                            cachedByUser.set(bare, hit.deviceJids);
                        } else {
                            toFetch.push(bare);
                        }
                    }
                    let devices = [];
                    if (toFetch.length > 0) {
                        try {
                            if (typeof sock.getUSyncDevices === 'function') {
                                devices = await sock.getUSyncDevices(toFetch, true, false);
                            }
                        } catch (err) {
                            logger.warn('syncDeviceList getUSyncDevices failed', err?.message || err);
                        }
                    }
                    const byUser = new Map();
                    for (const d of devices || []) {
                        if (!d?.jid) continue;
                        const bare = safeUserJid(d.jid);
                        if (!byUser.has(bare)) byUser.set(bare, new Set());
                        try {
                            byUser.get(bare).add(normalizeDeviceJid(d.jid));
                        } catch {
                            byUser.get(bare).add(d.jid);
                        }
                    }
                    return inputList.map((inputJid) => {
                        const bare = safeUserJid(inputJid);
                        if (cachedByUser.has(bare)) {
                            return { jid: bare, deviceJids: cachedByUser.get(bare) };
                        }
                        const set = byUser.get(bare);
                        let list = set && set.size > 0
                            ? Array.from(set)
                            : [bare];
                        list.sort((a, b) => {
                            const aPrimary = !/:\d+@/.test(a) || /:0@/.test(a);
                            const bPrimary = !/:\d+@/.test(b) || /:0@/.test(b);
                            return aPrimary === bPrimary ? 0 : (aPrimary ? -1 : 1);
                        });
                        const deviceJids = list.slice(0, 5);
                        this.deviceSyncCache.set(bare, { deviceJids, expiresAt: now + 60_000 });
                        if (this.deviceSyncCache.size > 200) {
                            const oldest = this.deviceSyncCache.keys().next().value;
                            if (oldest) this.deviceSyncCache.delete(oldest);
                        }
                        return { jid: bare, deviceJids };
                    });
                }
            },
            sessionResolver: {
                ensureSessionsBatch: async (devices) => {
                    const list = (devices || []).filter((j) => j && !String(j).endsWith('@g.us') && !String(j).endsWith('@call'));
                    if (list.length > 0 && typeof sock.assertSessions === 'function') {
                        await sock.assertSessions(list, false);
                    }
                    return list.map((jid) => ({
                        jid,
                        address: parseSignalAddressFromJid(jid),
                        session: null
                    }));
                }
            },
            signalProtocol: {
                decryptMessage: async (address, { type, ciphertext }) => {
                    const jid = addressToJid(address);
                    const buf = Buffer.from(ciphertext);
                    const decrypted = await sock.signalRepository.decryptMessage({
                        jid,
                        type,
                        ciphertext: buf
                    });
                    return toUint8(decrypted) || new Uint8Array(decrypted);
                },
                encryptMessagesBatch: async (entries) => {
                    const out = [];
                    for (const entry of entries || []) {
                        const jid = addressToJid(entry.address);
                        const data = Buffer.from(entry.plaintext);
                        const encrypted = await sock.signalRepository.encryptMessage({
                            jid,
                            data
                        });
                        out.push({
                            type: encrypted.type,
                            ciphertext: toUint8(encrypted.ciphertext) || new Uint8Array(encrypted.ciphertext)
                        });
                    }
                    return out;
                }
            },
            messageDispatch: {
                syncSignalSession: async (jid) => {
                    if (jid && !String(jid).endsWith('@g.us') && !String(jid).endsWith('@call') && typeof sock.assertSessions === 'function') {
                        await sock.assertSessions([jid], false);
                    }
                }
            }
        };

        const stores = {
            privacyToken: {
                getByJid: async (jid) => {
                    try {
                        const data = await sock.authState?.keys?.get?.('tctoken', [jid]);
                        const entry = data?.[jid];
                        if (!entry?.token) return null;
                        return { tcToken: toUint8(entry.token) };
                    } catch {
                        return null;
                    }
                }
            }
        };

        return {
            client: this.clientEmitter,
            deps,
            stores,
            logger,
            emit: (event, payload) => this.clientEmitter.emit(event, payload),
            registerIncomingHandler: ({ tag, prepend, handler }) => {
                const list = this.incomingHandlers[tag];
                if (!list) return () => {};
                if (prepend) list.unshift(handler);
                else list.push(handler);
                return () => {
                    const idx = list.indexOf(handler);
                    if (idx >= 0) list.splice(idx, 1);
                };
            }
        };
    }

    _enqueueStanza(fn) {
        this.stanzaQueue = this.stanzaQueue
            .then(fn)
            .catch((err) => {
                this.logger.error('stanza handler error', err?.message || err);
            });
    }

    _runHandlers(tag, frame) {
        const handlers = this.incomingHandlers[tag];
        if (!handlers || handlers.length === 0) return;
        this._enqueueStanza(async () => {
            if (this.disposed) return;
            for (const fn of handlers) {
                try {
                    const handled = await fn(frame);
                    if (handled) break;
                } catch (err) {
                    this.logger.error(`incoming ${tag} handler failed`, err?.message || err);
                }
            }
        });
    }

    _attachWebSocket() {
        const ws = this.sock?.ws;
        if (!ws || ws._voipBridgeWrapped) return;
        const origEmit = ws.emit.bind(ws);
        this._origWsEmit = origEmit;
        ws._voipBridgeWrapped = true;

        ws.emit = (event, ...args) => {
            if (!this.disposed) {
                const frame = args[0];
                if (event === 'CB:call') {
                    const inner = Array.isArray(frame?.content) ? frame.content[0] : null;
                    const meta = extractCallMetadataFromNode(frame);
                    if (process.env.VOIP_DEBUG === '1') console.log('[VOIP RX CALL]', {
                        from: frame?.attrs?.from,
                        id: frame?.attrs?.id,
                        tag: inner?.tag,
                        callId: meta.callId || inner?.attrs?.['call-id'],
                        callCreator: meta.callCreator || inner?.attrs?.['call-creator'],
                        groupJid: meta.groupJid || undefined,
                        type: inner?.attrs?.type,
                        joinable: inner?.attrs?.joinable,
                        isVoiceChat: meta.isVoiceChat || undefined,
                        isVideo: meta.isVideo || undefined
                    });

                    if (inner?.tag === 'terminate' && meta.isEnded) {
                        const endedGroup = meta.groupJid || (meta.callId ? this.callIdToGroup.get(meta.callId) : '');
                        if (endedGroup) {
                            this.voiceChatRecords.delete(endedGroup);
                            const prev = this.groupCallRecords.get(endedGroup);
                            if (prev) {
                                prev.joinable = false;
                                prev.endedReason = inner?.attrs?.reason || 'group_call_ended';
                                prev.updatedAt = Date.now();
                            }
                            this.emit('group_voice_chat_ended', { groupJid: endedGroup, callId: meta.callId });
                        }
                    }

                    if (
                        meta.groupJid &&
                        meta.callId &&
                        inner?.tag !== 'terminate' &&
                        inner?.tag !== 'reject' &&
                        !this.isCallConflicted(meta.callId)
                    ) {
                        this.callIdToGroup.set(meta.callId, meta.groupJid);
                        const existingLive = this.voip.getCall(meta.callId);
                        if (!existingLive || existingLive.isEnded) {
                            this.seedJoinableGroupCall({
                                callId: meta.callId,
                                callCreator: meta.callCreator || frame?.attrs?.from || meta.groupJid,
                                groupJid: meta.groupJid,
                                isVideo: meta.isVideo,
                                cause: meta.isVoiceChat ? 'voice_chat' : (inner?.tag || 'group_call'),
                                frame,
                                inner
                            });
                            if (inner?.tag !== 'offer') {
                                const rec = {
                                    callId: meta.callId,
                                    sessionId: meta.callId,
                                    callCreator: meta.callCreator || frame?.attrs?.from || '',
                                    mediaType: meta.isVideo ? 'video' : 'audio',
                                    isVideo: meta.isVideo,
                                    isVoiceChat: meta.isVoiceChat || /reminder|bcall|group_update/i.test(inner?.tag || ''),
                                    source: `call:${inner?.tag || 'unknown'}`,
                                    participant: meta.callCreator || '',
                                    detectedAt: Date.now()
                                };
                                this.voiceChatRecords.set(meta.groupJid, rec);
                                this._recordGroupCall({
                                    callId: meta.callId,
                                    groupJid: meta.groupJid,
                                    callCreator: rec.callCreator,
                                    isVideo: meta.isVideo,
                                    joinable: true,
                                    stateData: { state: 'joinable' }
                                });
                                this.emit('group_voice_chat_detected', { groupJid: meta.groupJid, record: rec });
                            }
                        }
                    }

                    sanitizeRelayEndpointsInNode(frame);
                    this._runHandlers('call', frame);
                    return true;
                }
                if (event === 'CB:ack,class:call') {
                    if (process.env.VOIP_DEBUG === '1') console.log('[VOIP RX ACK]', frame?.attrs);
                    const ackCallId = frame?.attrs?.['call-id'] || (String(frame?.attrs?.from || '').endsWith('@call') ? String(frame.attrs.from).replace('@call', '') : '');
                    const ackErr = frame?.attrs?.error ? String(frame.attrs.error) : '';
                    if (ackCallId && ackErr) {
                        this.lastAckErrorByCallId.set(ackCallId, ackErr);
                        if (frame?.attrs?.type === 'accept') {
                            this._abortFailedAcceptSession(ackCallId, ackErr);
                        }
                    }
                    sanitizeRelayEndpointsInNode(frame);
                    this._runHandlers('ack', frame);
                    return true;
                }
                if (event === 'CB:receipt' && isCallReceiptNode(frame)) {
                    this._runHandlers('receipt', frame);
                    return true;
                }
                if (event === 'CB:iq' && frame && typeof frame === 'object') {
                    const xmlns = String(frame?.attrs?.xmlns || '');
                    if (xmlns !== 'w:p') {
                        const meta = extractCallMetadataFromNode(frame);
                        if (meta.matchedTags.length > 0 || meta.callId || meta.lightweightKey) {
                            if (process.env.VOIP_DEBUG === '1') console.log('[VOIP RX IQ]', {
                                from: frame?.attrs?.from,
                                type: frame?.attrs?.type,
                                xmlns,
                                callId: meta.callId || undefined,
                                callCreator: meta.callCreator || undefined,
                                groupJid: meta.groupJid || undefined,
                                isVoiceChat: meta.isVoiceChat || undefined,
                                tags: meta.matchedTags
                            });
                            if (meta.groupJid && meta.groupJid.endsWith('@g.us') && meta.callId && !meta.isEnded) {
                                this._ingestDetectedGroupSession({
                                    groupJid: meta.groupJid,
                                    callId: meta.callId,
                                    callCreator: meta.callCreator || '',
                                    isVideo: meta.isVideo,
                                    isVoiceChat: meta.isVoiceChat || true,
                                    source: `iq:${xmlns || 'call'}`,
                                    frame
                                });
                            }
                        }
                    }
                }
                if (event === 'CB:notification' && frame && typeof frame === 'object') {
                    const nType = String(frame?.attrs?.type || '');
                    const nFrom = String(frame?.attrs?.from || '');
                    const children = Array.isArray(frame?.content) ? frame.content : [];
                    const firstChildTag = String(children[0]?.tag || '');
                    const meta = extractCallMetadataFromNode(frame);
                    const isUncommonGroupNotif =
                        nFrom.endsWith('@g.us') &&
                        !ROUTINE_NOTIFICATION_TYPES.has(nType) &&
                        !(nType === 'w:gp2' && STANDARD_GP2_CHILD_TAGS.has(firstChildTag));
                    if (meta.matchedTags.length > 0 || meta.callId || meta.lightweightKey || isUncommonGroupNotif) {
                        const cTag = meta.matchedTags[0] || firstChildTag || '';
                        if (process.env.VOIP_DEBUG === '1') console.log('[VOIP RX NOTIF]', {
                            from: frame?.attrs?.from,
                            participant: frame?.attrs?.participant,
                            type: nType,
                            childTag: cTag,
                            allChildren: children.map((c) => c?.tag).filter(Boolean),
                            callId: meta.callId || undefined,
                            callCreator: meta.callCreator || undefined,
                            groupJid: meta.groupJid || undefined,
                            isVoiceChat: meta.isVoiceChat || undefined,
                            isEnded: meta.isEnded || undefined
                        });
                        const groupJid = meta.groupJid;
                        if (groupJid && groupJid.endsWith('@g.us')) {
                            if (meta.isEnded) {
                                this.voiceChatRecords.delete(groupJid);
                                const prev = this.groupCallRecords.get(groupJid);
                                if (prev) {
                                    prev.joinable = false;
                                    prev.endedReason = 'group_call_ended';
                                    prev.updatedAt = Date.now();
                                }
                                this.emit('group_voice_chat_ended', { groupJid, callId: meta.callId });
                            } else if (meta.isVoiceChat || meta.callId || /bcall|voice|audio_chat|linked_group|call|reminder|lobby/i.test(`${nType}:${meta.matchedTags.join(':')}:${cTag}`)) {
                                this._ingestDetectedGroupSession({
                                    groupJid,
                                    callId: meta.callId || '',
                                    callCreator: meta.callCreator || frame?.attrs?.participant || '',
                                    isVideo: meta.isVideo,
                                    isVoiceChat: true,
                                    source: `notif:${nType || cTag}`,
                                    sessionId: meta.callId || frame?.attrs?.id || '',
                                    frame
                                });
                            }
                        }
                    }
                }
            }
            return origEmit(event, ...args);
        };
    }

    _attachMessageWatcher() {
        const ev = this.sock?.ev;
        if (!ev || ev._voipMsgWatched) return;
        ev._voipMsgWatched = true;
        ev.on('call', (calls) => {
            if (this.disposed || !Array.isArray(calls)) return;
            for (const c of calls) {
                const groupJid = c?.groupJid || (String(c?.chatId || '').endsWith('@g.us') ? c.chatId : '');
                if (!groupJid && !c?.isGroup) continue;
                console.log('[VOIP EV CALL]', {
                    id: c.id,
                    from: c.from,
                    chatId: c.chatId,
                    groupJid: groupJid || undefined,
                    status: c.status,
                    isVideo: c.isVideo,
                    offline: c.offline
                });
                if (!groupJid || !c.id) continue;
                if (c.status === 'terminate' || c.status === 'reject' || c.status === 'timeout') continue;
                if (this.isCallConflicted(c.id)) continue;
                const delayMs = c.status === 'offer' ? 450 : 0;
                setTimeout(() => {
                    if (this.disposed || this.isCallConflicted(c.id)) return;
                    const existingLive = this.voip.getCall(c.id);
                    if (!existingLive || existingLive.isEnded) {
                        this._ingestDetectedGroupSession({
                            groupJid,
                            callId: c.id,
                            callCreator: c.from || c.callerPn || '',
                            isVideo: !!c.isVideo,
                            isVoiceChat: true,
                            source: `ev_call:${c.status || 'offer'}`
                        });
                    }
                }, delayMs);
            }
        });
        ev.on('mex.notification', (payload) => {
            if (this.disposed || !payload) return;
            const meta = extractCallMetadataFromNode({ tag: 'mex', attrs: { op_name: payload.operation || '' }, content: JSON.stringify(payload.data || {}) });
            if (meta.matchedTags.length > 0 || meta.callId || meta.lightweightKey) {
                if (process.env.VOIP_DEBUG === '1') console.log('[VOIP RX MEX]', {
                    operation: payload.operation,
                    callId: meta.callId || undefined,
                    groupJid: meta.groupJid || undefined,
                    isVoiceChat: meta.isVoiceChat || undefined,
                    isEnded: meta.isEnded || undefined
                });
                if (meta.groupJid && meta.groupJid.endsWith('@g.us') && !meta.isEnded && (meta.callId || meta.isVoiceChat)) {
                    this._ingestDetectedGroupSession({
                        groupJid: meta.groupJid,
                        callId: meta.callId || '',
                        callCreator: meta.callCreator || '',
                        isVideo: meta.isVideo,
                        isVoiceChat: true,
                        source: `mex:${payload.operation || 'notif'}`
                    });
                }
            }
        });
        ev.on('messages.upsert', ({ messages }) => {
            if (this.disposed || !Array.isArray(messages)) return;
            for (const msg of messages) {
                const remoteJid = msg?.key?.remoteJid || '';
                const stubType = msg?.messageStubType;
                const m = unwrapMessageContent(msg?.message);
                const callLog = m?.callLogMesssage || m?.callLogMessage || null;
                const hasCallMsg = !!(m && (
                    m.bcallMessage ||
                    callLog ||
                    m.call ||
                    m.scheduledCallCreationMessage ||
                    m.scheduledCallEditMessage
                ));
                const hasCallStub = typeof stubType === 'number' && CALL_STUB_TYPES.has(stubType);
                if (!hasCallMsg && !hasCallStub) continue;

                if (process.env.VOIP_DEBUG === '1') console.log('[VOIP RX MSG]', {
                    remoteJid,
                    fromMe: msg.key?.fromMe,
                    participant: msg.key?.participant,
                    stubType: hasCallStub ? stubType : undefined,
                    stubParams: hasCallStub ? msg.messageStubParameters : undefined,
                    hasBcall: !!m?.bcallMessage,
                    bcall: m?.bcallMessage || undefined,
                    callLog: callLog || undefined,
                    scheduledCall: m?.scheduledCallCreationMessage || undefined
                });

                const targetGroup =
                    (callLog?.groupJid && String(callLog.groupJid).endsWith('@g.us') ? String(callLog.groupJid) : '') ||
                    (remoteJid.endsWith('@g.us') ? remoteJid : '');

                if (!targetGroup) continue;

                if (stubType === 184) {
                    this.voiceChatRecords.delete(targetGroup);
                    continue;
                }

                if (m?.bcallMessage) {
                    const callId = String(m.bcallMessage.sessionId || '');
                    const isVideo = Number(m.bcallMessage.mediaType) === 2;
                    const creator = msg?.key?.participant || msg?.participant || '';
                    this._ingestDetectedGroupSession({
                        groupJid: targetGroup,
                        callId,
                        callCreator: creator,
                        isVideo,
                        isVoiceChat: true,
                        source: 'bcallMessage',
                        sessionId: callId || msg?.key?.id || ''
                    });
                    continue;
                }

                if (callLog) {
                    const outcome = callLog.callOutcome;
                    const isTerminatedOutcome = outcome === 2 || outcome === 3 || outcome === 4 ||
                        outcome === 'FAILED' || outcome === 'REJECTED' || outcome === 'ACCEPTED_ELSEWHERE';
                    if (isTerminatedOutcome) continue;

                    const isVideo = Boolean(callLog.isVideo);
                    const isVoiceChat = callLog.callType === 2 || callLog.callType === 'VOICE_CHAT' || outcome === 5 || outcome === 'ONGOING';
                    const callId = String(callLog.callId || '');
                    const creator = String(callLog.callCreatorJid || msg?.key?.participant || '');
                    this._ingestDetectedGroupSession({
                        groupJid: targetGroup,
                        callId,
                        callCreator: creator,
                        isVideo,
                        isVoiceChat,
                        source: 'callLogMessage',
                        sessionId: callId || msg?.key?.id || ''
                    });
                    continue;
                }

                if (stubType === 181 || stubType === 162 || stubType === 45) {
                    let parsedCallId = '';
                    let parsedCreator = msg?.key?.participant || '';
                    const params = Array.isArray(msg?.messageStubParameters) ? msg.messageStubParameters : [];
                    for (const p of params) {
                        if (!p) continue;
                        if (typeof p === 'string' && p.trim().startsWith('{')) {
                            try {
                                const j = JSON.parse(p);
                                parsedCallId = parsedCallId || j.callId || j.call_id || j.sessionId || j.id || '';
                                parsedCreator = parsedCreator || j.callCreator || j.callCreatorJid || j.creator || '';
                            } catch {}
                        } else if (typeof p === 'string' && /^[A-Fa-f0-9]{16,64}$/.test(p.trim()) && !parsedCallId) {
                            parsedCallId = p.trim();
                        } else if (typeof p === 'string' && /@(s\.whatsapp\.net|lid)$/.test(p.trim()) && !parsedCreator) {
                            parsedCreator = p.trim();
                        }
                    }
                    if (!parsedCallId) {
                        const prev = this.groupCallRecords.get(targetGroup);
                        if (prev?.callId && prev.joinable !== false) parsedCallId = prev.callId;
                        if (!parsedCreator && prev?.callCreator) parsedCreator = prev.callCreator;
                    }
                    this._ingestDetectedGroupSession({
                        groupJid: targetGroup,
                        callId: parsedCallId,
                        callCreator: parsedCreator,
                        isVideo: false,
                        isVoiceChat: stubType === 181 || stubType === 162,
                        source: `stub:${stubType}`,
                        sessionId: parsedCallId || msg?.key?.id || '',
                        stubType
                    });
                }
            }
        });
    }

    _detachWebSocket() {
        const ws = this.sock?.ws;
        if (ws && this._origWsEmit && ws._voipBridgeWrapped) {
            try {
                ws.emit = this._origWsEmit;
                delete ws._voipBridgeWrapped;
            } catch {}
        }
        this._origWsEmit = null;
    }

    _recordGroupCall(call, extra = {}) {
        const groupJid = call?.groupJid || this.callIdToGroup.get(call?.callId);
        if (!groupJid) return null;
        this.callIdToGroup.set(call.callId, groupJid);
        const prev = this.groupCallRecords.get(groupJid);
        const endedReason = extra.endedReason ?? (call.isEnded ? call.stateData?.endReason : undefined);
        const joinableFlag = NON_JOINABLE_END_REASONS.has(endedReason)
            ? false
            : (extra.joinable ?? call.joinable ?? prev?.joinable ?? true);
        const rec = {
            callId: call.callId,
            groupJid,
            callCreator: call.callCreator || prev?.callCreator || '',
            state: call.stateData?.state || prev?.state || 'unknown',
            isVideo: call.isVideo ?? prev?.isVideo ?? false,
            joinable: joinableFlag,
            endedReason,
            updatedAt: Date.now()
        };
        this.groupCallRecords.set(groupJid, rec);
        return rec;
    }

    _wireEvents() {
        this.clientEmitter.on('voip_call_incoming', (call) => {
            console.log('[VOIP INCOMING]', {
                callId: call.callId,
                peerJid: call.peerJid,
                callCreator: call.callCreator,
                groupJid: call.groupJid,
                isGroupCall: call.isGroupCall,
                joinable: call.joinable,
                canAccept: call.canAccept,
                state: call.stateData?.state
            });
            if (!call.isGroupCall) {
                this.voip.rejectCall(call.callId, EndCallReason.Declined).catch(() => {});
                return;
            }
            const rec = this._recordGroupCall(call);
            this.emit('group_call_incoming', { call, record: rec });
        });

        this.clientEmitter.on('voip_call_state', (call) => {
            console.log('[VOIP STATE]', {
                callId: call.callId,
                groupJid: call.groupJid,
                isGroupCall: call.isGroupCall,
                state: call.stateData?.state
            });
            if (call.isGroupCall || this.callIdToGroup.has(call.callId)) {
                const rec = this._recordGroupCall(call);
                this.emit('group_call_state', { call, record: rec });
            }
        });

        this.clientEmitter.on('voip_call_ended', (call) => {
            console.log('[VOIP ENDED]', {
                callId: call.callId,
                groupJid: call.groupJid,
                reason: call.stateData?.endReason
            });
            if (call.isGroupCall || this.callIdToGroup.has(call.callId)) {
                const reason = call.stateData?.endReason;
                const groupJid = call.groupJid || this.callIdToGroup.get(call.callId);
                const isConflict = reason === EndCallReason.AcceptedElsewhere || reason === 'accepted_elsewhere';
                if (isConflict && call.callId) {
                    this.conflictedCallIds.set(call.callId, Date.now() + 90_000);
                    if (groupJid) this.voiceChatRecords.delete(groupJid);
                }
                const rec = this._recordGroupCall(call, {
                    endedReason: reason,
                    ...(isConflict ? { joinable: false } : {})
                });
                this.emit('group_call_ended', { call, record: rec, reason });
            }
        });

        this.clientEmitter.on('voip_call_participants_changed', (payload) => {
            this.emit('group_call_participants_changed', payload);
        });

        this.clientEmitter.on('voip_call_outbound_audio_finished', (call) => {
            this.emit('call_outbound_audio_finished', call);
        });

        this.clientEmitter.on('voip_call_error', (err) => {
            this.logger.error('voip_call_error', err?.message || err);
            this.emit('voip_error', err);
        });
    }

    isCallConflicted(callId) {
        if (!callId) return false;
        const exp = this.conflictedCallIds.get(callId);
        if (!exp) return false;
        if (Date.now() >= exp) {
            this.conflictedCallIds.delete(callId);
            return false;
        }
        return true;
    }

    _abortFailedAcceptSession(callId, errCode) {
        const groupJid = this.callIdToGroup.get(callId);
        if (errCode === '409') {
            this.conflictedCallIds.set(callId, Date.now() + 90_000);
        }
        if (groupJid) {
            if (errCode === '409' || errCode === '404' || errCode === '410' || errCode === '412') {
                this.voiceChatRecords.delete(groupJid);
                const rec = this.groupCallRecords.get(groupJid);
                if (rec && rec.callId === callId) {
                    rec.joinable = false;
                    rec.endedReason = `ack_${errCode}`;
                    rec.updatedAt = Date.now();
                }
            }
        }
        const session = this.voip?.manager?.calls?.get?.(callId);
        if (session && !session.info?.isEnded) {
            try {
                session.handleCallTerminate(errCode === '409' ? 'accepted_elsewhere' : 'failed');
                this.voip?.manager?.release?.(callId);
            } catch {}
        }
    }

    _ingestDetectedGroupSession({ groupJid, callId = '', callCreator = '', isVideo = false, isVoiceChat = true, source = 'notif', sessionId = '', stubType, frame = null, inner = null }) {
        if (!groupJid || !String(groupJid).endsWith('@g.us')) return null;
        if (callId && this.isCallConflicted(callId)) return null;
        if (callId) {
            this.seedJoinableGroupCall({
                callId,
                callCreator: callCreator || groupJid,
                groupJid,
                isVideo: !!isVideo,
                cause: source,
                frame,
                inner
            });
            this._recordGroupCall({
                callId,
                groupJid,
                callCreator: callCreator || '',
                isVideo: !!isVideo,
                joinable: true,
                stateData: { state: 'joinable' }
            });
        }
        const rec = {
            callId: callId || '',
            sessionId: sessionId || callId || '',
            callCreator: callCreator || '',
            mediaType: isVideo ? 'video' : 'audio',
            isVideo: !!isVideo,
            isVoiceChat: !!isVoiceChat,
            source,
            participant: callCreator || '',
            stubType,
            detectedAt: Date.now()
        };
        this.voiceChatRecords.set(groupJid, rec);
        this.emit('group_voice_chat_detected', { groupJid, record: rec });
        return rec;
    }

    async resolveLidJid(rawJid, { allowNetwork = true } = {}) {
        const clean = String(rawJid || '').trim().replace(/:\d+(?=@)/, '');
        if (!clean) return '';
        if (clean.endsWith('@lid')) return clean;
        const userPart = clean.split('@')[0];
        if (!userPart) return '';
        try {
            const mapped = await this.sock?.signalRepository?.lidMapping?.getLIDForPN?.(clean);
            if (mapped) return safeUserJid(mapped);
        } catch {}
        try {
            const stored = await this.sock?.authState?.keys?.get?.('lid-mapping', [userPart]);
            const lidVal = stored?.[userPart];
            if (lidVal) return `${String(lidVal).replace(/:\d+$/, '')}@lid`;
        } catch {}
        if (!allowNetwork) return '';
        if (typeof this.sock?.getUSyncDevices === 'function') {
            try {
                await this.sock.getUSyncDevices([clean], true, false);
                const mappedAfter = await this.sock?.signalRepository?.lidMapping?.getLIDForPN?.(clean);
                if (mappedAfter) return safeUserJid(mappedAfter);
            } catch {}
        }
        if (typeof this.sock?.onWhatsApp === 'function') {
            try {
                const res = await this.sock.onWhatsApp(clean);
                if (res?.[0]?.lid) return safeUserJid(res[0].lid);
            } catch {}
        }
        return '';
    }

    async resolveGroupParticipantsToLids(groupJid, explicitJids = null) {
        const creds = this.ctx.deps.authClient.getCurrentCredentials();
        const mePn = safeUserJid(creds.meJid || '');
        const meLid = safeUserJid(creds.meLid || '');
        const isSelf = (j) => {
            const s = safeUserJid(j);
            return !s || s === mePn || s === meLid;
        };

        let meta = null;
        try {
            meta = await this.sock.groupMetadata(groupJid);
        } catch {}
        const groupLidByPn = new Map();
        const groupKnownLids = new Set();
        for (const p of meta?.participants || []) {
            const pid = p.id ? safeUserJid(p.id) : '';
            const plid = p.lid ? safeUserJid(p.lid) : '';
            const ppn = p.phoneNumber ? safeUserJid(p.phoneNumber) : '';
            if (plid && plid.endsWith('@lid')) groupKnownLids.add(plid);
            if (pid && pid.endsWith('@lid')) groupKnownLids.add(pid);
            if (pid && plid && pid.endsWith('@s.whatsapp.net') && plid.endsWith('@lid')) groupLidByPn.set(pid, plid);
            if (ppn && plid && plid.endsWith('@lid')) groupLidByPn.set(ppn, plid);
        }

        const out = [];
        const seen = new Set();
        const pushParticipant = async (candidate, fallbackPn = '', allowNetwork = false) => {
            if (!candidate || isSelf(candidate)) return false;
            let lid = '';
            const clean = safeUserJid(candidate);
            if (clean.endsWith('@lid')) {
                lid = clean;
            } else {
                const userNum = clean.split('@')[0];
                if (userNum && groupKnownLids.has(`${userNum}@lid`)) {
                    lid = `${userNum}@lid`;
                } else {
                    lid = groupLidByPn.get(clean) || (await this.resolveLidJid(fallbackPn || clean, { allowNetwork }));
                }
            }
            const chosen = lid || (clean.endsWith('@s.whatsapp.net') && !meLid ? clean : '');
            if (!chosen || isSelf(chosen) || seen.has(chosen)) return false;
            seen.add(chosen);
            out.push({ jid: chosen });
            return true;
        };

        if (Array.isArray(explicitJids) && explicitJids.length > 0) {
            for (const j of explicitJids) {
                await pushParticipant(j, '', true);
                if (out.length >= MAX_OFFER_PARTICIPANTS) break;
            }
            if (out.length >= 2) return out;
        }

        const allParticipants = Array.isArray(meta?.participants) ? meta.participants : [];
        const prioritized = [
            ...allParticipants.filter((p) => p.admin === 'superadmin' || p.admin === 'admin'),
            ...allParticipants.filter((p) => !p.admin)
        ];

        for (const p of prioritized) {
            await pushParticipant(p.lid || p.id || p.jid, p.phoneNumber || p.id || '', false);
            if (out.length >= MAX_OFFER_PARTICIPANTS) break;
        }

        if (out.length === 0 && prioritized.length > 0) {
            const fallbackPns = prioritized
                .map((p) => safeUserJid(p.phoneNumber || p.id || p.jid || ''))
                .filter((j) => j && j.endsWith('@s.whatsapp.net') && !isSelf(j))
                .slice(0, 3);
            if (fallbackPns.length > 0 && typeof this.sock?.getUSyncDevices === 'function') {
                try { await this.sock.getUSyncDevices(fallbackPns, true, false); } catch {}
            }
            for (const pn of fallbackPns) {
                await pushParticipant(pn, pn, false);
                if (out.length >= MAX_OFFER_PARTICIPANTS) break;
            }
        }
        return out;
    }

    waitForVoiceChatReady(callId, timeoutMs = 20000) {
        const existing = this.voip.getCall(callId);
        if (existing?.stateData?.state === CallState.Active) {
            return Promise.resolve({ status: 'active', call: existing });
        }
        if (existing?.isEnded) {
            const ackErr = this.lastAckErrorByCallId.get(callId);
            const suffix = ackErr ? ` — ack error ${ackErr}` : '';
            return Promise.reject(new Error(`Voice Chat gagal tersambung (${existing.stateData?.endReason || 'ended'}${suffix})`));
        }

        return new Promise((resolve, reject) => {
            let timer = null;
            let ackSeenTimer = null;
            const cleanup = () => {
                if (timer) clearTimeout(timer);
                if (ackSeenTimer) clearTimeout(ackSeenTimer);
                this.clientEmitter.off('voip_call_state', onState);
                this.clientEmitter.off('voip_call_ended', onEnded);
            };
            const onState = (call) => {
                if (call.callId !== callId) return;
                if (call.stateData?.state === CallState.Active) {
                    cleanup();
                    resolve({ status: 'active', call });
                    return;
                }
                if (call.stateData?.state === CallState.Ringing && call.relayData?.endpoints?.length && !ackSeenTimer) {
                    ackSeenTimer = setTimeout(() => {
                        cleanup();
                        resolve({ status: 'lobby', call });
                    }, 1500);
                }
            };
            const onEnded = (call) => {
                if (call.callId !== callId) return;
                cleanup();
                const ackErr = this.lastAckErrorByCallId.get(callId);
                const suffix = ackErr ? ` — server error ${ackErr}` : '';
                reject(new Error(`Voice Chat ditolak / berakhir (${call.stateData?.endReason || 'ended'}${suffix})`));
            };
            timer = setTimeout(() => {
                cleanup();
                const latest = this.voip.getCall(callId);
                if (latest && !latest.isEnded && latest.relayData?.endpoints?.length) {
                    resolve({ status: 'lobby', call: latest });
                } else {
                    reject(new Error('Timeout menunggu Voice Chat grup terbuka'));
                }
            }, timeoutMs);

            this.clientEmitter.on('voip_call_state', onState);
            this.clientEmitter.on('voip_call_ended', onEnded);
        });
    }

    async startVoiceChat(groupJid, opts = {}) {
        if (!opts.allowRingingOffer) {
            throw new Error(
                'Belum ada Voice Chat / Call Audio grup aktif. Mulai *Obrolan Suara (Voice Chat)* dari header grup atau undang nomor bot agar bot auto-join tanpa ringing & aman dari batasan WhatsApp.'
            );
        }

        const now = Date.now();
        const lastAttempt = this.lastOfferAttemptByGroup.get(groupJid);
        if (lastAttempt && now < lastAttempt.blockedUntil) {
            const waitSec = Math.max(1, Math.ceil((lastAttempt.blockedUntil - now) / 1000));
            throw new Error(`Jeda aman WhatsApp aktif (${waitSec} detik lagi)${lastAttempt.reason ? ` setelah respons ${lastAttempt.reason}` : ''} agar akun tidak terkena pembatasan.`);
        }

        const participants = (await this.resolveGroupParticipantsToLids(groupJid, opts.explicitJids || opts.participants?.map?.((p) => p?.jid || p))).slice(0, 4);
        if (!participants.length) {
            throw new Error('Tidak ditemukan peserta LID valid di grup ini untuk memulai panggilan.');
        }
        this.lastOfferAttemptByGroup.set(groupJid, {
            at: now,
            blockedUntil: now + VOICE_CHAT_OFFER_COOLDOWN_MS,
            reason: ''
        });
        let callId;
        try {
            callId = await this.voip.startCall({
                groupJid,
                participants,
                isVideo: !!opts.isVideo
            });
        } catch (err) {
            throw err;
        }
        try {
            const ready = await this.waitForVoiceChatReady(callId, opts.timeoutMs ?? 18000);
            return {
                callId,
                status: ready.status === 'active' ? 'started_vc' : 'started_vc_lobby',
                call: ready.call || this.voip.getCall(callId)
            };
        } catch (err) {
            const ackErr = this.lastAckErrorByCallId.get(callId);
            if (ackErr === '412' || ackErr === '429' || ackErr === '503' || /412|429|setup_failed/i.test(String(err?.message || ''))) {
                this.lastOfferAttemptByGroup.set(groupJid, {
                    at: Date.now(),
                    blockedUntil: Date.now() + VOICE_CHAT_REFUSAL_COOLDOWN_MS,
                    reason: ackErr ? `server ${ackErr}` : 'setup_failed'
                });
            }
            throw err;
        }
    }

    prepareJoinableCallForRejoin(callId) {
        const joinableCalls = this.voip?.manager?.joinableCalls;
        const entry = typeof joinableCalls?.get === 'function' ? joinableCalls.get(callId) : null;
        if (entry) {
            entry.relayData = undefined;
            entry.relayTransactionId = null;
        }
        return entry;
    }

    exportPersistableRecords() {
        const out = {};
        const now = Date.now();
        const maxAgeMs = 30 * 60 * 1000;
        const isRealGroupJid = (g) => /^\d+(?:-\d+)?@g\.us$/.test(String(g || ''));
        for (const [groupJid, rec] of this.groupCallRecords.entries()) {
            if (!isRealGroupJid(groupJid) || !rec?.callId || rec.joinable === false) continue;
            if (now - (rec.updatedAt || 0) > maxAgeMs) continue;
            out[groupJid] = {
                callId: rec.callId,
                groupJid,
                callCreator: rec.callCreator || '',
                isVideo: !!rec.isVideo,
                isVoiceChat: !!this.voiceChatRecords.get(groupJid)?.isVoiceChat,
                source: this.voiceChatRecords.get(groupJid)?.source || 'persisted',
                updatedAt: rec.updatedAt || now
            };
        }
        for (const [groupJid, vc] of this.voiceChatRecords.entries()) {
            const cid = vc?.callId || vc?.sessionId || '';
            if (!isRealGroupJid(groupJid) || !cid || now - (vc.detectedAt || 0) > maxAgeMs) continue;
            if (!out[groupJid]) {
                out[groupJid] = {
                    callId: cid,
                    groupJid,
                    callCreator: vc.callCreator || vc.participant || '',
                    isVideo: !!vc.isVideo,
                    isVoiceChat: !!vc.isVoiceChat,
                    source: vc.source || 'persisted_vc',
                    updatedAt: vc.detectedAt || now
                };
            }
        }
        return out;
    }

    hydratePersistedRecords(records) {
        if (!records || typeof records !== 'object') return 0;
        let count = 0;
        const now = Date.now();
        const maxAgeMs = 30 * 60 * 1000;
        for (const [groupJid, rec] of Object.entries(records)) {
            if (!/^\d+(?:-\d+)?@g\.us$/.test(String(groupJid || '')) || !rec?.callId) continue;
            if (now - (rec.updatedAt || 0) > maxAgeMs) continue;
            if (this.groupCallRecords.has(groupJid) || this.voiceChatRecords.has(groupJid)) continue;
            this.callIdToGroup.set(rec.callId, groupJid);
            this.seedJoinableGroupCall({
                callId: rec.callId,
                callCreator: rec.callCreator || groupJid,
                groupJid,
                isVideo: !!rec.isVideo,
                cause: rec.source || 'persisted'
            });
            this.groupCallRecords.set(groupJid, {
                callId: rec.callId,
                groupJid,
                callCreator: rec.callCreator || '',
                state: 'joinable',
                isVideo: !!rec.isVideo,
                joinable: true,
                updatedAt: rec.updatedAt || now
            });
            if (rec.isVoiceChat !== false) {
                this.voiceChatRecords.set(groupJid, {
                    callId: rec.callId,
                    sessionId: rec.callId,
                    callCreator: rec.callCreator || '',
                    mediaType: rec.isVideo ? 'video' : 'audio',
                    isVideo: !!rec.isVideo,
                    isVoiceChat: true,
                    source: rec.source || 'persisted',
                    participant: rec.callCreator || '',
                    detectedAt: rec.updatedAt || now
                });
            }
            count++;
        }
        return count;
    }

    getActiveCallForGroup(groupJid) {
        for (const call of this.voip.getCalls()) {
            if (call.groupJid === groupJid && !call.isEnded) {
                return call;
            }
        }
        return null;
    }

    getTrackedCallRecord(groupJid) {
        return this.groupCallRecords.get(groupJid) || null;
    }

    getVoiceChatRecord(groupJid) {
        return this.voiceChatRecords.get(groupJid) || null;
    }

    clearVoiceChatRecord(groupJid) {
        if (groupJid) this.voiceChatRecords.delete(groupJid);
    }

    seedJoinableGroupCall({ callId, callCreator, groupJid, isVideo = false, cause = 'voice_chat', frame = null, inner = null }) {
        if (!callId || !groupJid) return false;
        const joinableCalls = this.voip?.manager?.joinableCalls;
        if (!joinableCalls) return false;
        this.callIdToGroup.set(callId, groupJid);
        const existing = typeof joinableCalls.get === 'function' ? joinableCalls.get(callId) : null;
        if (!existing && typeof joinableCalls.restore === 'function') {
            const creds = this.ctx?.deps?.authClient?.getCurrentCredentials?.();
            const fallbackCreator = this.groupCallRecords.get(groupJid)?.callCreator || creds?.meLid || creds?.meJid || groupJid;
            const creator = callCreator && !String(callCreator).endsWith('@g.us') && !String(callCreator).endsWith('@call')
                ? callCreator
                : fallbackCreator;
            joinableCalls.restore({
                callId,
                callCreator: creator,
                groupJid,
                cause,
                mediaType: isVideo ? 'video' : 'audio',
                voipSettings: undefined,
                relayData: undefined,
                relayTransactionId: null,
                participants: undefined,
                rosterTransactionId: null
            });
        }
        if (frame && inner && typeof joinableCalls.follow === 'function') {
            try {
                joinableCalls.follow(frame, inner, callId);
            } catch {}
        }
        return true;
    }

    isCallJoinable(callId) {
        if (!callId) return false;
        try {
            if (typeof this.voip?.manager?.getJoinableCall === 'function') {
                return !!this.voip.manager.getJoinableCall(callId);
            }
        } catch {}
        return true;
    }

    waitForCallActive(callId, timeoutMs = 25000) {
        const existing = this.voip.getCall(callId);
        if (existing?.stateData?.state === CallState.Active) {
            return Promise.resolve(existing);
        }
        if (existing?.isEnded) {
            return Promise.reject(new Error(`Call ${callId} sudah berakhir (${existing.stateData?.endReason || 'ended'})`));
        }

        return new Promise((resolve, reject) => {
            let timer = null;
            const cleanup = () => {
                if (timer) clearTimeout(timer);
                this.clientEmitter.off('voip_call_state', onState);
                this.clientEmitter.off('voip_call_ended', onEnded);
            };
            const onState = (call) => {
                if (call.callId !== callId) return;
                if (call.stateData?.state === CallState.Active) {
                    cleanup();
                    resolve(call);
                }
            };
            const onEnded = (call) => {
                if (call.callId !== callId) return;
                cleanup();
                const ackErr = this.lastAckErrorByCallId.get(callId);
                if (ackErr === '409' || call.stateData?.endReason === EndCallReason.AcceptedElsewhere) {
                    reject(new Error('Perangkat utama/lain dari akun bot sudah berada di panggilan ini (409 / accepted_elsewhere). Keluarkan HP utama bot dari Voice Chat lalu coba lagi.'));
                    return;
                }
                const suffix = ackErr ? ` (server error ${ackErr})` : '';
                reject(new Error(`Panggilan berakhir sebelum tersambung (${call.stateData?.endReason || 'ended'}${suffix})`));
            };
            timer = setTimeout(() => {
                cleanup();
                reject(new Error('Timeout menunggu telepon grup tersambung'));
            }, timeoutMs);

            this.clientEmitter.on('voip_call_state', onState);
            this.clientEmitter.on('voip_call_ended', onEnded);
        });
    }

    dispose() {
        if (this.disposed) return;
        this.disposed = true;
        this._detachWebSocket();
        try {
            this.voip?.dispose?.();
        } catch {}
        this.clientEmitter.removeAllListeners();
        this.removeAllListeners();
    }
}

const bridgesBySocket = new WeakMap();

function ensureVoipBridge(sock, options = {}) {
    if (!sock) throw new Error('Socket WhatsApp tidak tersedia');
    const existing = bridgesBySocket.get(sock);
    if (existing && !existing.disposed) {
        existing._attachWebSocket();
        existing._attachMessageWatcher();
        return existing;
    }
    if (global.__activeVoipBridge && global.__activeVoipBridge.sock !== sock) {
        try {
            global.__activeVoipBridge.dispose();
        } catch {}
    }
    const bridge = new BaileysVoipBridge(sock, options);
    bridgesBySocket.set(sock, bridge);
    global.__activeVoipBridge = bridge;
    return bridge;
}

const _exports = {
    BaileysVoipBridge,
    ensureVoipBridge,
    CallState,
    EndCallReason
};

export default _exports
export { _exports as 'module.exports' }
