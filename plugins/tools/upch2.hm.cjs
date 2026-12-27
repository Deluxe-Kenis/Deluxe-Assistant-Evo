// cr: haimiya md saca
// tools/upch2 — satu file: metadata + kode fitur (gabungan dari engine7/plugins/tools/upch2.js)
const __hm = require("../../haimiya/lib/adapter/e7.js")
const __meta = {
  "name": "upch2",
  "command": [
    "upch2",
    "setchid2",
    "addchid2",
    "getchid2",
    "setchid",
    "addchid",
    "getchid",
    "delchid"
  ],
  "category": "tools",
  "desc": "Varian broadcast ke channel dari Haimiya MD.",
  "usage": ".upch2 <teks>",
  "owner": true,
  "group": false,
  "private": false,
  "premium": false,
  "cooldown": 5,
  "energi": 1,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/tools").split('\\').join('/')
module.exports = __hm.plugin("tools/upch2", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/upch2.js'
  const __hmExports = {};
  const FEATURE_CREDIT = "Fitur By: Haimiya MD\nFitur SC Bot Haimiya MD 👑";
  
  
  const chid = require("../../haimiya/lib/chid.js");

  const handler = async (m, { sock, text, command }) => {
    const cmd = String(command || "").toLowerCase().replace(/2$/, "");

    if (cmd === "setchid") {
      const id = chid.normalize(text);
      if (!id) return await m.reply("Gunakan: .setchid <id channel>\nContoh: .setchid 120363429860975544@newsletter");
      chid.set(id);
      return await m.reply(`ID channel berhasil disimpan: ${id}`);
    }

    if (cmd === "addchid") {
      const id = chid.normalize(text);
      if (!id) return await m.reply("Gunakan: .addchid <id channel>\nContoh: .addchid 120363429860975544@newsletter");
      return await m.reply(chid.add(id) ? `ID channel berhasil ditambahkan: ${id}` : "ID channel sudah ada dalam daftar.");
    }

    if (cmd === "delchid") {
      const id = chid.normalize(text);
      if (!id) return await m.reply("Gunakan: .delchid <id channel>");
      chid.del(id);
      return await m.reply(`ID channel dihapus: ${id}`);
    }

    if (cmd === "getchid") {
      const list = chid.targets();
      return await m.reply(list.length ? `ID channel Anda:\n${list.join("\n")}` : "Belum ada ID channel yang disimpan.");
    }

    const chidList = chid.targets();
    if (!chidList || chidList.length === 0) return await m.reply("Set dulu ID channel dengan .setchid atau .addchid");

    if (!text && !m.quoted) return await m.reply("Masukkan teks atau reply media dengan teks");
  
    let messageOptions = {};

    // stiker audio (stiker + suara): bukan gambar/audio biasa, jadi dikirim lewat lib/audiosticker2 (jalur saluran khusus)
    const findAudioSticker = (o, d = 0) => {
      if (!o || typeof o !== "object" || d > 7 || Buffer.isBuffer(o) || o instanceof Uint8Array) return null;
      if (o.audioMessage && typeof o.audioMessage === "object" && (o.mediaKey || o.directPath || o.url)) return o; // isi stickerMessage
      if (o.stickerMessage && o.stickerMessage.audioMessage) return o.stickerMessage;
      for (const k of Object.keys(o)) {
        if (k === "audioMessage") continue;
        const r = findAudioSticker(o[k], d + 1);
        if (r) return r;
      }
      return null;
    };
    const asSticker = m.quoted
      ? [m.quoted.message, m.quoted.msg, m.quoted.fakeObj, m.contextInfo?.quotedMessage].map((x) => findAudioSticker(x)).find(Boolean)
      : null;
    if (asSticker) {
      const as2 = require("../../haimiya/lib/audiosticker2.js");
      const premium = /(^|\s)-premium(\s|$)/i.test(String(text || ""));
      let ok = 0;
      const fail = [];
      let reup = null; // unduh + unggah ulang hanya bila teruskan langsung gagal
      for (const target of chidList) {
        try {
          // 1) teruskan langsung (field media asli, tanpa unduh) — cara plugin upstc
          await as2.forwardAudioSticker(sock, target, asSticker, { premium });
          ok++;
          continue;
        } catch (e1) {
          console.log("[upch2] teruskan langsung gagal, coba unggah ulang:", e1.message);
        }
        try {
          // 2) unduh gambar + suara lalu unggah ulang ke saluran
          if (!reup) {
            const { downloadContentFromMessage } = require("@whiskeysockets/baileys");
            const grab = async (media, type) => {
              const stream = await downloadContentFromMessage(media, type);
              const chunks = [];
              for await (const c of stream) chunks.push(c);
              return Buffer.concat(chunks);
            };
            reup = { webp: await grab(asSticker, "sticker"), opus: await grab(asSticker.audioMessage, "audio") };
          }
          await as2.sendAudioSticker(sock, target, reup.webp, reup.opus);
          ok++;
        } catch (e2) {
          fail.push(`${target}: ${e2.message}`);
        }
      }
      return await m.reply(ok ? `Stiker audio${premium ? " premium" : ""} berhasil dikirim ke ${ok} channel.` + (fail.length ? `\nGagal:\n${fail.join("\n")}` : "") : `Gagal mengirim stiker audio:\n${fail.join("\n")}`);
    }

    if (m.quoted && m.quoted.mimetype) {
      let mime = m.quoted.mimetype;
  
      if (/sticker/i.test(String(m.quoted.mtype || "")) || /webp/.test(mime)) {
        messageOptions = {
          sticker: await m.quoted.download()
        };
      } else if (/image/.test(mime)) {
        messageOptions = {
          image: await m.quoted.download(),
          caption: text || m.quoted.text || ""
        };
      } else if (/video/.test(mime)) {
        messageOptions = {
          video: await m.quoted.download(),
          caption: text || m.quoted.text || "",
          mimetype: mime
        };
      } else if (/audio/.test(mime)) {
        messageOptions = {
          audio: await m.quoted.download(),
          mimetype: "audio/mp4",
          fileName: "audio.mp3",
          ptt: true,
          contextInfo: {
            forwardingScore: 1,
            isForwarded: true,
            forwardedNewsletterMessageInfo: {
              newsletterJid: chidList[0], 
              serverMessageId: null,
              newsletterName: "Haimiya MD",
            },
            externalAdReplyOffOffOff: {
              title: "Cihuyy",
              body: text || "Pesan audio",
              thumbnailUrl: "https://files.catbox.moe/liodxn.jpg", // Ubah sama thumbnail bot kalian
              sourceUrl: null,
              mediaType: 1,
              renderLargerThumbnail: false,
            },
          }
        };
      } else if (/sticker/.test(mime)) {
        messageOptions = {
          sticker: await m.quoted.download()
        };
      }
    } else {
      messageOptions = { text: text };
    }
  
    if (m.quoted && !messageOptions.text && !messageOptions.image && !messageOptions.video && !messageOptions.audio && !messageOptions.sticker && !text) {
      return await m.reply("Tipe pesan ini belum didukung .upch2.");
    }

    for (const chid of chidList) {
      await sock.sendMessage(chid, messageOptions);
    }
  
    await m.reply("Pesan berhasil dikirim ke semua channel.");
  };
  
  
  const __hmDefault = handler;
  const pluginConfig = {
    name: 'upch2',
    alias: ['setchid2', 'addchid2', 'getchid2', 'setchid', 'addchid', 'getchid', 'delchid'],
    category: 'tools',
    description: 'Varian broadcast ke channel dari Haimiya MD.',
    usage: '.upch2 <teks>',
    example: '.upch2 <teks>',
    isOwner: true,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 1,
    isEnabled: true,
  };
  
  
  
  Object.defineProperty(__hmExports, "FEATURE_CREDIT", { enumerable: true, get: () => FEATURE_CREDIT });
  Object.defineProperty(__hmExports, "default", { enumerable: true, get: () => __hmDefault });
  Object.defineProperty(__hmExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__hmExports, "handler", { enumerable: true, get: () => handler });
  return __hmExports
})
