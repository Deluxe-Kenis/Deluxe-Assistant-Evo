/**
 * Sumber      : https://whatsapp.com/channel/0029Vb9noMi1dAwBYFjvAx26
 * Dibuat oleh : Fauzan
 * Nomor       : 6285933887116 (https://wa.me/6285933887116)
 *
 * Jangan hapus atau ubah watermark di atas, atau script ini otomatis tidak berjalan.
 */

import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

export const meta = {
  name: 'wabutton',
  description: 'Toolkit button interaktif WA biasa (quick reply, list menu, CTA URL/copy/call, carousel) + preset Start Chatting button & parser respons untuk Baileys ESM',
  author: 'Fauzan',
  contact: '6285933887116',
  source: 'https://whatsapp.com/channel/0029Vb9noMi1dAwBYFjvAx26'
};

const _SIG_TAG = '25e28b3844618c4d';
const _SELF_PATH = fileURLToPath(import.meta.url.split('?')[0]);

function _readWmState() {
  try {
    const head = fs.readFileSync(_SELF_PATH, 'utf8').replace(/\r\n/g, '\n').slice(0, 600);
    const pick = (re) => ((head.match(re) || [])[1] || '').trim();
    const payload = [
      pick(/Sumber\s*:\s*(\S+)/i),
      pick(/Dibuat\s+oleh\s*:\s*([^\n\r*]+)/i),
      pick(/Nomor\s*:\s*(\d+)/i),
      String(meta?.source || '').trim(),
      String(meta?.author || '').trim(),
      String(meta?.contact || '').trim()
    ].join('|');
    const key = crypto.createHash('sha256').update(payload).digest();
    const tag = crypto.createHash('sha256').update(key).digest().subarray(0, 8).toString('hex');
    return { ok: tag === _SIG_TAG, key };
  } catch {
    return { ok: false, key: Buffer.alloc(32) };
  }
}

function _unlock(hexStr) {
  const { ok, key } = _readWmState();
  const raw = Buffer.from(hexStr, 'hex');
  const out = Buffer.alloc(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw[i] ^ key[i % key.length];
  return { ok, value: out.toString('utf8') };
}

const _NF = _unlock('b6f2e20b51c95fd2128ec2');
const _MIX = _unlock('b5faee0743');
const _BIZ = _unlock('bafaec');

const NATIVE_FLOW_TAG = _NF.value;
const NATIVE_FLOW_MIXED = _MIX.value;
const BIZ_TAG = _BIZ.value;

const DEFAULT_BAILEYS_PACKAGES = [
  '@whiskeysockets/baileys',
  'baileys',
  '@rexxhayanasi/elaina-baileys',
  '@itsukichan/baileys',
  '@adiwajshing/baileys'
];

let _cachedBaileys = null;

function _verifyWm() {
  const st = _readWmState();
  if (!_NF.ok || !_MIX.ok || !_BIZ.ok || !st.ok || NATIVE_FLOW_TAG !== 'native_flow') {
    throw new Error('Watermark script diubah atau dihapus. Script tidak dapat dijalankan.');
  }
}

export function isPrivateChatJid(jid = '') {
  _verifyWm();
  const s = String(jid || '').trim();
  return Boolean(s) && !s.endsWith('@g.us') && !s.endsWith('@broadcast') && !s.endsWith('@newsletter');
}

export function normalizeWaPhone(input = '', { defaultCountryCode = '62' } = {}) {
  _verifyWm();
  let digits = String(input || '').replace(/\D/g, '');
  if (!digits) return '';
  const cc = String(defaultCountryCode || '').replace(/\D/g, '');
  if (digits.startsWith('0') && cc) digits = cc + digits.slice(1);
  return digits;
}

export function buildWaMeUrl(phone, text = '', options = {}) {
  _verifyWm();
  const cleanPhone = normalizeWaPhone(phone, options);
  if (!cleanPhone) {
    throw new Error('Nomor WhatsApp tidak valid untuk membuat link wa.me.');
  }
  const base = `https://wa.me/${cleanPhone}`;
  const msg = String(text || '').trim();
  return msg ? `${base}?text=${encodeURIComponent(msg)}` : base;
}

export function quickReply(displayText, id, extra = {}) {
  _verifyWm();
  const display_text = String(displayText || '').trim();
  if (!display_text) throw new Error('displayText wajib diisi untuk tombol quick_reply.');
  const buttonId = String(id ?? display_text).trim();
  return {
    name: 'quick_reply',
    buttonParamsJson: JSON.stringify({
      display_text,
      id: buttonId,
      ...extra
    })
  };
}

export function ctaUrl(displayText, url, { merchantUrl = '', webviewInteraction = false, ...extra } = {}) {
  _verifyWm();
  const display_text = String(displayText || '').trim();
  const targetUrl = String(url || '').trim();
  if (!display_text || !/^https?:\/\//i.test(targetUrl)) {
    throw new Error('displayText dan url http(s) valid wajib diisi untuk tombol cta_url.');
  }
  return {
    name: 'cta_url',
    buttonParamsJson: JSON.stringify({
      display_text,
      url: targetUrl,
      merchant_url: merchantUrl || targetUrl,
      ...(webviewInteraction ? { webview_interaction: true } : {}),
      ...extra
    })
  };
}

export function ctaCopy(displayText, copyCode, { id = '', ...extra } = {}) {
  _verifyWm();
  const display_text = String(displayText || '').trim();
  const copy_code = String(copyCode ?? '');
  if (!display_text || !copy_code) {
    throw new Error('displayText dan copyCode wajib diisi untuk tombol cta_copy.');
  }
  return {
    name: 'cta_copy',
    buttonParamsJson: JSON.stringify({
      display_text,
      id: id || `copy_${Date.now()}`,
      copy_code,
      ...extra
    })
  };
}

export function ctaCall(displayText, phoneNumber, { id = '', ...extra } = {}) {
  _verifyWm();
  const display_text = String(displayText || '').trim();
  const phone_number = String(phoneNumber || '').trim();
  if (!display_text || !phone_number) {
    throw new Error('displayText dan phoneNumber wajib diisi untuk tombol cta_call.');
  }
  return {
    name: 'cta_call',
    buttonParamsJson: JSON.stringify({
      display_text,
      ...(id ? { id } : {}),
      phone_number,
      ...extra
    })
  };
}

export function singleSelect(title, sections = [], extra = {}) {
  _verifyWm();
  const menuTitle = String(title || '').trim();
  if (!menuTitle) throw new Error('title wajib diisi untuk tombol single_select.');
  if (!Array.isArray(sections) || !sections.length) {
    throw new Error('sections wajib berupa array minimal 1 grup opsi.');
  }
  const normalizedSections = sections.map((sec) => ({
    title: String(sec?.title || '').trim(),
    ...(sec?.highlightLabel || sec?.highlight_label
      ? { highlight_label: String(sec.highlightLabel || sec.highlight_label) }
      : {}),
    rows: (Array.isArray(sec?.rows) ? sec.rows : []).map((row) => ({
      ...(row?.header ? { header: String(row.header) } : {}),
      title: String(row?.title || '').trim(),
      ...(row?.description ? { description: String(row.description) } : {}),
      id: String(row?.id ?? row?.title ?? '').trim()
    }))
  }));
  return {
    name: 'single_select',
    buttonParamsJson: JSON.stringify({
      title: menuTitle,
      sections: normalizedSections,
      ...extra
    })
  };
}

function normalizeButtonEntry(btn) {
  if (!btn || typeof btn !== 'object') {
    throw new Error('Format button tidak valid.');
  }
  if (typeof btn.name === 'string' && typeof btn.buttonParamsJson === 'string') {
    return { name: btn.name, buttonParamsJson: btn.buttonParamsJson };
  }
  const type = String(btn.type || btn.name || 'quick_reply').toLowerCase();
  if (type === 'quick_reply' || type === 'reply') {
    return quickReply(btn.text || btn.displayText || btn.display_text, btn.id);
  }
  if (type === 'cta_url' || type === 'url') {
    return ctaUrl(btn.text || btn.displayText || btn.display_text, btn.url, {
      merchantUrl: btn.merchantUrl || btn.merchant_url || '',
      webviewInteraction: Boolean(btn.webviewInteraction)
    });
  }
  if (type === 'cta_copy' || type === 'copy') {
    return ctaCopy(btn.text || btn.displayText || btn.display_text, btn.copyCode ?? btn.copy_code ?? btn.code, {
      id: btn.id || ''
    });
  }
  if (type === 'cta_call' || type === 'call') {
    return ctaCall(btn.text || btn.displayText || btn.display_text, btn.phone || btn.phoneNumber || btn.phone_number, {
      id: btn.id || ''
    });
  }
  if (type === 'single_select' || type === 'list') {
    return singleSelect(btn.title || btn.text || 'Pilih Menu', btn.sections || []);
  }
  throw new Error(`Tipe tombol tidak dikenal: ${type}`);
}

export function buildAdditionalNodes({ flowName = NATIVE_FLOW_MIXED, flowVersion = '9', extraNodes = [] } = {}) {
  _verifyWm();
  // Binary <biz><interactive type="native_flow"> node is required so regular WhatsApp clients render nativeFlow buttons.
  return [
    {
      tag: BIZ_TAG,
      attrs: {},
      content: [
        {
          tag: 'interactive',
          attrs: { type: NATIVE_FLOW_TAG, v: '1' },
          content: [{ tag: NATIVE_FLOW_TAG, attrs: { v: String(flowVersion), name: String(flowName) } }]
        }
      ]
    },
    ...(Array.isArray(extraNodes) ? extraNodes : [])
  ];
}

export async function resolveBaileys(provided = null, packages = DEFAULT_BAILEYS_PACKAGES) {
  _verifyWm();
  const pickExports = (mod) => {
    const src = mod?.default && typeof mod.default === 'object' && !mod.generateWAMessageFromContent ? mod.default : mod;
    if (src && typeof src.generateWAMessageFromContent === 'function') {
      return {
        generateWAMessageFromContent: src.generateWAMessageFromContent,
        prepareWAMessageMedia: src.prepareWAMessageMedia || null,
        proto: src.proto || null
      };
    }
    return null;
  };

  if (provided) {
    const found = pickExports(provided);
    if (!found) throw new Error('Objek baileys yang diberikan tidak memiliki generateWAMessageFromContent.');
    return found;
  }

  if (_cachedBaileys) return _cachedBaileys;

  for (const pkg of packages) {
    try {
      const mod = await import(pkg);
      const found = pickExports(mod);
      if (found) {
        _cachedBaileys = found;
        return found;
      }
    } catch {}
  }

  throw new Error(
    `Library Baileys tidak ditemukan (${packages.join(', ')}). Install Baileys di project atau kirim lewat options.baileys.`
  );
}

function normalizeMediaInput(media) {
  if (!media) return null;
  if (Buffer.isBuffer(media)) return { image: media };
  if (typeof media === 'string') return { image: { url: media } };
  if (typeof media === 'object') {
    if (media.image || media.video || media.document) return media;
    if (media.url) return { image: { url: media.url } };
  }
  return null;
}

export function buildInteractivePayload({
  title = '',
  subtitle = '',
  body = '',
  text = '',
  footer = '',
  buttons = [],
  mediaAttachment = null,
  contextInfo = undefined,
  messageParams = {},
  flowName = NATIVE_FLOW_MIXED,
  extraNodes = []
} = {}) {
  _verifyWm();
  const normalizedButtons = (Array.isArray(buttons) ? buttons : []).map(normalizeButtonEntry);
  if (!normalizedButtons.length) {
    throw new Error('Minimal 1 tombol wajib diberikan.');
  }

  const bodyText = String(body || text || '').trim();
  const headerObj = {
    ...(title ? { title: String(title) } : {}),
    ...(subtitle ? { subtitle: String(subtitle) } : {}),
    hasMediaAttachment: Boolean(mediaAttachment),
    ...(mediaAttachment || {})
  };

  const interactiveMessage = {
    header: headerObj,
    ...(bodyText ? { body: { text: bodyText } } : {}),
    ...(footer ? { footer: { text: String(footer) } } : {}),
    nativeFlowMessage: {
      buttons: normalizedButtons,
      messageParamsJson: typeof messageParams === 'string' ? messageParams : JSON.stringify(messageParams || {}),
      messageVersion: 1
    },
    ...(contextInfo ? { contextInfo } : {})
  };

  return {
    messageContent: {
      messageContextInfo: { messageSecret: crypto.randomBytes(32) },
      interactiveMessage
    },
    additionalNodes: buildAdditionalNodes({ flowName, extraNodes })
  };
}

export async function sendInteractive(sock, jid, options = {}) {
  _verifyWm();
  if (!sock || typeof sock.relayMessage !== 'function') {
    throw new Error('Socket Baileys tidak valid (relayMessage tidak ditemukan).');
  }
  if (!jid || typeof jid !== 'string') {
    throw new Error('JID tujuan wajib diisi.');
  }

  const baileys = await resolveBaileys(options.baileys || null);
  let mediaAttachment = options.mediaAttachment || null;

  const mediaSpec = normalizeMediaInput(options.media);
  if (mediaSpec && !mediaAttachment) {
    if (typeof baileys.prepareWAMessageMedia !== 'function' || typeof sock.waUploadToServer !== 'function') {
      throw new Error('prepareWAMessageMedia / sock.waUploadToServer dibutuhkan untuk header media.');
    }
    mediaAttachment = await baileys.prepareWAMessageMedia(mediaSpec, { upload: sock.waUploadToServer });
  }

  const { messageContent, additionalNodes } = buildInteractivePayload({
    ...options,
    mediaAttachment
  });

  const waMsg = baileys.generateWAMessageFromContent(jid, messageContent, {
    ...(options.quoted ? { quoted: options.quoted } : {}),
    ...(options.userJid || sock.user?.id ? { userJid: options.userJid || sock.user?.id } : {})
  });

  await sock.relayMessage(jid, waMsg.message, {
    messageId: waMsg.key.id,
    additionalNodes
  });

  return waMsg;
}

export async function sendQuickReply(sock, jid, { title = '', subtitle = '', body = '', text = '', footer = '', buttons = [], ...rest } = {}) {
  _verifyWm();
  const mapped = (Array.isArray(buttons) ? buttons : []).slice(0, 10).map((b) =>
    typeof b === 'string'
      ? quickReply(b, b)
      : b?.name && b?.buttonParamsJson
        ? b
        : quickReply(b.text || b.displayText || b.display_text, b.id)
  );
  return sendInteractive(sock, jid, { title, subtitle, body: body || text, footer, buttons: mapped, ...rest });
}

export async function sendListMenu(sock, jid, { title = '', subtitle = '', body = '', text = '', footer = '', buttonText = 'Pilih Menu', sections = [], ...rest } = {}) {
  _verifyWm();
  return sendInteractive(sock, jid, {
    title,
    subtitle,
    body: body || text,
    footer,
    buttons: [singleSelect(buttonText, sections)],
    ...rest
  });
}

export async function sendCtaUrl(sock, jid, { title = '', subtitle = '', body = '', text = '', footer = '', buttonText = 'Buka Tautan', url = '', buttons = null, ...rest } = {}) {
  _verifyWm();
  const list = Array.isArray(buttons) && buttons.length
    ? buttons.slice(0, 3).map((b) => (b?.name && b?.buttonParamsJson ? b : ctaUrl(b.text || b.displayText, b.url, b)))
    : [ctaUrl(buttonText, url)];
  return sendInteractive(sock, jid, { title, subtitle, body: body || text, footer, buttons: list, ...rest });
}

export async function sendCtaCopy(
  sock,
  jid,
  {
    title = '',
    subtitle = '',
    body = '',
    text = '',
    footer = '',
    buttonText = 'Salin Teks',
    copyCode = '',
    copyId = '',
    attachDocumentOnPrivate = true,
    fileName = 'salinan.txt',
    mimetype = 'text/plain',
    ...rest
  } = {}
) {
  _verifyWm();
  const btn = ctaCopy(buttonText, copyCode, { id: copyId });
  let media = rest.media || null;

  // WhatsApp 1-on-1 private chats drop text-only cta_copy buttons unless paired with a media/document header.
  if (!media && attachDocumentOnPrivate && isPrivateChatJid(jid) && typeof sock?.waUploadToServer === 'function') {
    media = {
      document: Buffer.from(String(copyCode), 'utf8'),
      mimetype,
      fileName
    };
  }

  return sendInteractive(sock, jid, {
    ...rest,
    title,
    subtitle,
    body: body || text || 'Tekan tombol di bawah untuk menyalin.',
    footer,
    media,
    buttons: [btn]
  });
}

export async function sendCarousel(sock, jid, { body = '', text = '', footer = '', cards = [], contextInfo = undefined, ...rest } = {}) {
  _verifyWm();
  if (!sock || typeof sock.relayMessage !== 'function') {
    throw new Error('Socket Baileys tidak valid (relayMessage tidak ditemukan).');
  }
  if (!Array.isArray(cards) || !cards.length) {
    throw new Error('cards wajib berupa array minimal 1 kartu.');
  }

  const baileys = await resolveBaileys(rest.baileys || null);
  const builtCards = [];

  for (const card of cards.slice(0, 10)) {
    let mediaAttachment = card.mediaAttachment || null;
    const mediaSpec = normalizeMediaInput(card.media || card.image || card.video);
    if (mediaSpec && !mediaAttachment) {
      if (typeof baileys.prepareWAMessageMedia !== 'function' || typeof sock.waUploadToServer !== 'function') {
        throw new Error('prepareWAMessageMedia / sock.waUploadToServer dibutuhkan untuk kartu carousel.');
      }
      mediaAttachment = await baileys.prepareWAMessageMedia(mediaSpec, { upload: sock.waUploadToServer });
    }
    const btns = (Array.isArray(card.buttons) ? card.buttons : []).map(normalizeButtonEntry);
    builtCards.push({
      header: {
        ...(card.title ? { title: String(card.title) } : {}),
        ...(card.subtitle ? { subtitle: String(card.subtitle) } : {}),
        hasMediaAttachment: Boolean(mediaAttachment),
        ...(mediaAttachment || {})
      },
      ...(card.body || card.text ? { body: { text: String(card.body || card.text) } } : {}),
      ...(card.footer ? { footer: { text: String(card.footer) } } : {}),
      nativeFlowMessage: {
        buttons: btns,
        messageParamsJson: '{}',
        messageVersion: 1
      }
    });
  }

  const messageContent = {
    messageContextInfo: { messageSecret: crypto.randomBytes(32) },
    interactiveMessage: {
      ...(body || text ? { body: { text: String(body || text) } } : {}),
      ...(footer ? { footer: { text: String(footer) } } : {}),
      carouselMessage: { cards: builtCards },
      ...(contextInfo ? { contextInfo } : {})
    }
  };

  const waMsg = baileys.generateWAMessageFromContent(jid, messageContent, {
    ...(rest.quoted ? { quoted: rest.quoted } : {}),
    ...(rest.userJid || sock.user?.id ? { userJid: rest.userJid || sock.user?.id } : {})
  });

  await sock.relayMessage(jid, waMsg.message, {
    messageId: waMsg.key.id,
    additionalNodes: buildAdditionalNodes({ extraNodes: rest.extraNodes })
  });

  return waMsg;
}

export function buildStartChattingPayload({
  mode = 'reply',
  title = 'Mulai Percakapan',
  subtitle = '',
  body = 'Halo! Tekan tombol di bawah untuk mulai ngobrol dengan bot.',
  footer = '',
  buttonText = 'Start Chatting',
  buttonId = 'start_chatting',
  phone = '',
  prefillText = 'Halo, saya mau mulai chat!',
  extraButtons = [],
  mediaAttachment = null,
  contextInfo = undefined
} = {}) {
  _verifyWm();
  const normalizedMode = String(mode || 'reply').toLowerCase();
  const buttons = [];

  if (normalizedMode === 'wa' || normalizedMode === 'url') {
    const waLink = buildWaMeUrl(phone, prefillText);
    buttons.push(ctaUrl(buttonText, waLink));
  } else if (normalizedMode === 'both' || normalizedMode === 'hybrid') {
    buttons.push(quickReply(buttonText, buttonId));
    if (phone) {
      buttons.push(ctaUrl('Chat Langsung', buildWaMeUrl(phone, prefillText)));
    }
  } else {
    buttons.push(quickReply(buttonText, buttonId));
  }

  for (const extra of Array.isArray(extraButtons) ? extraButtons : []) {
    buttons.push(normalizeButtonEntry(extra));
  }

  return buildInteractivePayload({
    title,
    subtitle,
    body,
    footer,
    buttons,
    mediaAttachment,
    contextInfo
  });
}

export async function sendStartChatting(sock, jid, options = {}) {
  _verifyWm();
  const normalizedMode = String(options.mode || 'reply').toLowerCase();
  const buttons = [];

  const buttonText = options.buttonText || 'Start Chatting';
  const buttonId = options.buttonId || 'start_chatting';
  const prefillText = options.prefillText ?? 'Halo, saya mau mulai chat!';

  if (normalizedMode === 'wa' || normalizedMode === 'url') {
    buttons.push(ctaUrl(buttonText, buildWaMeUrl(options.phone, prefillText)));
  } else if (normalizedMode === 'both' || normalizedMode === 'hybrid') {
    buttons.push(quickReply(buttonText, buttonId));
    if (options.phone) {
      buttons.push(ctaUrl(options.directChatText || 'Chat Langsung', buildWaMeUrl(options.phone, prefillText)));
    }
  } else {
    buttons.push(quickReply(buttonText, buttonId));
  }

  for (const extra of Array.isArray(options.extraButtons) ? options.extraButtons : []) {
    buttons.push(normalizeButtonEntry(extra));
  }

  return sendInteractive(sock, jid, {
    ...options,
    title: options.title ?? 'Mulai Percakapan',
    body: options.body || options.text || 'Halo! Tekan tombol di bawah untuk mulai ngobrol dengan bot.',
    footer: options.footer ?? '',
    buttons
  });
}

export function parseButtonResponse(rawMessage) {
  _verifyWm();
  if (!rawMessage || typeof rawMessage !== 'object') return null;

  let msg = rawMessage.message || rawMessage;
  const wrappers = [
    'ephemeralMessage',
    'viewOnceMessage',
    'viewOnceMessageV2',
    'viewOnceMessageV2Extension',
    'documentWithCaptionMessage'
  ];
  for (let i = 0; i < 6 && msg; i++) {
    const key = wrappers.find((w) => msg[w]?.message);
    if (!key) break;
    msg = msg[key].message;
  }
  if (!msg || typeof msg !== 'object') return null;

  const nativeResp = msg.interactiveResponseMessage?.nativeFlowResponseMessage;
  if (nativeResp) {
    let params = {};
    try {
      params = JSON.parse(nativeResp.paramsJson || '{}');
    } catch {}
    const id = String(params.id || params.selectedRowId || params.selectedId || '').trim();
    const text = String(
      msg.interactiveResponseMessage?.body?.text ||
      params.display_text ||
      params.title ||
      id
    ).trim();
    return {
      source: 'native_flow',
      name: nativeResp.name || null,
      id: id || null,
      text: text || null,
      params
    };
  }

  const btnResp = msg.buttonsResponseMessage;
  if (btnResp) {
    return {
      source: 'buttons_response',
      name: 'quick_reply',
      id: btnResp.selectedButtonId || null,
      text: btnResp.selectedDisplayText || null,
      params: null
    };
  }

  const tplResp = msg.templateButtonReplyMessage;
  if (tplResp) {
    return {
      source: 'template_button',
      name: 'quick_reply',
      id: tplResp.selectedId || null,
      text: tplResp.selectedDisplayText || null,
      params: null
    };
  }

  const listResp = msg.listResponseMessage;
  if (listResp) {
    return {
      source: 'list_response',
      name: 'single_select',
      id: listResp.singleSelectReply?.selectedRowId || null,
      text: listResp.title || null,
      params: null
    };
  }

  return null;
}

export default {
  meta,
  isPrivateChatJid,
  normalizeWaPhone,
  buildWaMeUrl,
  quickReply,
  ctaUrl,
  ctaCopy,
  ctaCall,
  singleSelect,
  buildAdditionalNodes,
  resolveBaileys,
  buildInteractivePayload,
  buildStartChattingPayload,
  sendInteractive,
  sendQuickReply,
  sendListMenu,
  sendCtaUrl,
  sendCtaCopy,
  sendCarousel,
  sendStartChatting,
  parseButtonResponse
};

const isDirectRun =
  process.argv[1] && fileURLToPath(import.meta.url.split('?')[0]) === fs.realpathSync(process.argv[1]);

if (isDirectRun) {
  const [cmd = 'start-chatting', ...rest] = process.argv.slice(2);
  const mode = cmd.toLowerCase();

  let output;
  if (mode === 'quick-reply' || mode === 'quick') {
    output = buildInteractivePayload({
      title: 'Menu Utama',
      body: 'Pilih tombol cepat di bawah ini:',
      footer: 'WhatsApp Bot',
      buttons: [
        quickReply('Menu', '.menu'),
        quickReply('Status Bot', '.ping'),
        ctaUrl('Website', 'https://zanxcode.pages.dev')
      ]
    });
  } else if (mode === 'list') {
    output = buildInteractivePayload({
      title: 'Daftar Fitur',
      body: 'Pilih kategori yang ingin dilihat:',
      footer: 'WhatsApp Bot',
      buttons: [
        singleSelect('Buka Menu', [
          {
            title: 'Populer',
            rows: [
              { title: 'Start Chatting', description: 'Mulai obrolan interaktif', id: 'start_chatting' },
              { title: 'Cek Status', description: 'Lihat status & respon bot', id: '.ping' }
            ]
          }
        ])
      ]
    });
  } else if (mode === 'wa-start' && rest[0]) {
    output = buildStartChattingPayload({
      mode: 'wa',
      phone: rest[0],
      prefillText: rest.slice(1).join(' ') || 'Halo, saya mau mulai chat!'
    });
  } else {
    output = buildStartChattingPayload({
      mode: 'reply',
      title: 'Selamat Datang',
      body: 'Tekan tombol Start Chatting di bawah untuk mulai ngobrol dengan bot.',
      footer: 'WhatsApp Bot',
      buttonText: 'Start Chatting',
      buttonId: 'start_chatting',
      extraButtons: [quickReply('Lihat Menu', '.menu')]
    });
  }

  const serializable = JSON.parse(
    JSON.stringify(output, (_k, v) =>
      v && v.type === 'Buffer' && Array.isArray(v.data) ? `<Buffer ${v.data.length} bytes>` : v
    )
  );
  console.log(JSON.stringify(serializable, null, 2));
}
