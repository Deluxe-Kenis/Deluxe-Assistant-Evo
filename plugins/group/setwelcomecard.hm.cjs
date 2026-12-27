// cr: haimiya md saca
// group/setwelcomecard — atur kartu welcome "Cyber Card" per grup (aktif/nonaktif, teks, warna, zona, latar).
// Mesin gambar: lib/welcomecyber.js. Pesan caption tetap diatur lewat .setwelcome.
const __hm = require("../../haimiya/lib/adapter/e3.js")
const __meta = {
  "name": "setwelcomecard",
  "command": ["setwelcomecard", "welcomecard", "setwc", "kartuwelcome"],
  "category": "group",
  "desc": "Atur kartu welcome Cyber Card (aktif, teks, warna, zona waktu, latar)",
  "usage": ".setwelcomecard <on|off|judul|aturan|quote|badge|sistem|warna|zona|bg|reset|tes>",
  "owner": false,
  "group": true,
  "private": false,
  "premium": false,
  "admin": true,
  "botAdmin": false,
  "cooldown": 3,
  "energi": 0,
  "needs": { "apikeys": [], "scrapers": [], "assets": [] }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/group").split('\\').join('/')
module.exports = __hm.plugin("group/setwelcomecard", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/setwelcomecard.js'
  const __hmExports = {};
  const { getDatabase } = require("../../haimiya/lib/ext/src/lib/haimiya-database.js");
  const pluginConfig = {
    name: "setwelcomecard",
    alias: ["welcomecard", "setwc", "kartuwelcome"],
    category: "group",
    description: "Atur kartu welcome Cyber Card",
    usage: ".setwelcomecard <on|off|judul|aturan|quote|badge|sistem|warna|zona|bg|reset|tes>",
    example: ".setwelcomecard warna biru",
    isOwner: false,
    isPremium: false,
    isGroup: true,
    isPrivate: false,
    isAdmin: true,
    cooldown: 3,
    energi: 0,
    isEnabled: true,
  };

  async function handler(m, { sock }) {
    const card = require("../../haimiya/lib/welcomecyber.js");
    const wimg = require("../../haimiya/lib/welcomeimg.js");
    const db = getDatabase();
    const raw = (m.fullArgs?.trim() || m.args.join(" ") || "").trim();
    const sub = (raw.split(/\s+/)[0] || "").toLowerCase();
    const val = raw.slice(sub.length).trim();
    const p = m.prefix || ".";
    const cfg = card.get(m.chat);
    const L = card.LIMITS;

    const textKeys = {
      judul: "title", title: "title",
      aturan: "rules", rules: "rules", rule: "rules",
      quote: "quote", kutipan: "quote",
      badge: "badge", lencana: "badge",
      sistem: "system", system: "system",
    };

    // ---- bantuan / status ----
    if (!sub || sub === "help" || sub === "status" || sub === "info") {
      const zone = Object.entries(card.ZONES).find(([, v]) => v === cfg.tz)?.[0]?.toUpperCase() || cfg.tz;
      const hasBg = !!wimg.get(m.chat);
      return m.reply(
        `🪪 *KARTU WELCOME — CYBER CARD*\n` +
        `Status: *${cfg.enabled ? "AKTIF ✅" : "mati"}*\n\n` +
        `*Pengaturan grup ini*\n` +
        `• Judul: ${cfg.title}\n` +
        `• Aturan: ${cfg.rules}\n` +
        `• Quote: ${cfg.quote || "(kosong)"}\n` +
        `• Badge: ${cfg.badge || "(kosong)"}\n` +
        `• Sistem: ${cfg.system}\n` +
        `• Warna: ${cfg.accent}\n` +
        `• Zona waktu: ${zone}\n` +
        `• Latar kustom: ${hasBg ? "ada" : "tidak ada (langit berbintang)"}\n\n` +
        `*Perintah*\n` +
        `${p}setwelcomecard on / off\n` +
        `${p}setwelcomecard judul <teks>  (maks ${L.title})\n` +
        `${p}setwelcomecard aturan <teks>  (maks ${L.rules})\n` +
        `${p}setwelcomecard quote <teks>  (maks ${L.quote}, "hapus" untuk kosongkan)\n` +
        `${p}setwelcomecard badge <teks>  (maks ${L.badge})\n` +
        `${p}setwelcomecard sistem <teks>  (maks ${L.system})\n` +
        `${p}setwelcomecard warna <${Object.keys(card.PRESETS).join("|")}|#hex>\n` +
        `${p}setwelcomecard zona <wib|wita|wit>\n` +
        `${p}setwelcomecard bg  (kirim/reply gambar) · bg hapus\n` +
        `${p}setwelcomecard tes · reset\n\n` +
        `Teks bisa pakai {group} {count} {user}.\n` +
        `Caption pesan welcome diatur lewat ${p}setwelcome <pesan>.`,
      );
    }

    // ---- on / off ----
    if (["on", "aktif", "nyala", "1"].includes(sub)) {
      card.set(m.chat, { enabled: true });
      db.setGroup(m.chat, { welcome: true });
      db.save();
      m.react("✅");
      return m.reply(`✅ Kartu welcome *Cyber Card* aktif di grup ini.\nCoba dengan *${p}teswelcome* atau *${p}setwelcomecard tes*.`);
    }
    if (["off", "mati", "nonaktif", "0"].includes(sub)) {
      card.set(m.chat, { enabled: false });
      m.react("✅");
      return m.reply(`✅ Kartu welcome dimatikan. Welcome kembali memakai tipe biasa (*${p}setwelcometype*).`);
    }

    // ---- teks ----
    if (textKeys[sub]) {
      const key = textKeys[sub];
      if (!val) return m.reply(`Isi teksnya.\nContoh: *${p}setwelcomecard ${sub} ${key === "rules" ? "Dilarang spam & promosi" : "teks kamu"}*`);
      if (/^(hapus|kosong|reset|-)$/i.test(val) && ["quote", "badge"].includes(key)) {
        card.set(m.chat, { [key]: "" });
        return m.reply(`✅ ${key} dikosongkan.`);
      }
      const clean = card.clean(val);
      if (!clean) return m.reply("❌ Teks tidak valid (emoji dan simbol khusus tidak bisa dirender di kartu).");
      if (clean.length > L[key]) return m.reply(`❌ Terlalu panjang (${clean.length}). Maksimal ${L[key]} karakter.`);
      card.set(m.chat, { [key]: clean });
      m.react("✅");
      return m.reply(`✅ ${key} diubah menjadi:\n${clean}\n\nLihat hasilnya: *${p}setwelcomecard tes*`);
    }

    // ---- warna ----
    if (["warna", "color", "colour", "aksen"].includes(sub)) {
      const c = card.normColor(val);
      if (!c) return m.reply(`❌ Warna tidak dikenal.\nPilih: ${Object.keys(card.PRESETS).join(", ")}\nAtau kode hex, mis. *${p}setwelcomecard warna #ff6b00*`);
      card.set(m.chat, { accent: c });
      m.react("✅");
      return m.reply(`✅ Warna kartu diubah ke *${c}*.\nLihat hasilnya: *${p}setwelcomecard tes*`);
    }

    // ---- zona waktu ----
    if (["zona", "zone", "tz", "waktu"].includes(sub)) {
      const z = card.ZONES[val.toLowerCase()];
      if (!z) return m.reply(`Pilih zona: *wib*, *wita*, atau *wit*.\nContoh: *${p}setwelcomecard zona wita*`);
      card.set(m.chat, { tz: z });
      m.react("✅");
      return m.reply(`✅ Zona waktu kartu: *${val.toUpperCase()}*.`);
    }

    // ---- latar ----
    if (["bg", "latar", "background", "gambar"].includes(sub)) {
      if (/^(hapus|del|delete|reset|no)$/i.test(val)) {
        const had = wimg.clear(m.chat);
        db.setGroup(m.chat, { welcomeImage: "" });
        db.save();
        return m.reply(had ? "✅ Latar kustom dihapus (kembali ke langit berbintang)." : "ℹ️ Grup ini belum punya latar kustom.");
      }
      const src = m.isImage ? m : m.quoted?.isImage ? m.quoted : null;
      if (!src) return m.reply(`Kirim gambar dengan caption *${p}setwelcomecard bg*, atau reply gambar lalu ketik *${p}setwelcomecard bg*.\nHapus: *${p}setwelcomecard bg hapus*`);
      let buf = null;
      try { buf = await src.download(); } catch {}
      if (!buf || !buf.length) return m.reply("❌ Gagal mengunduh gambar, coba kirim ulang.");
      wimg.save(m.chat, buf);
      db.setGroup(m.chat, { welcomeImage: "1" });
      db.save();
      m.react("✅");
      return m.reply(`✅ Latar kartu diubah.\nLihat hasilnya: *${p}setwelcomecard tes*`);
    }

    // ---- tes ----
    if (["tes", "test", "preview", "cek"].includes(sub)) {
      m.react("🕕");
      const meta = await sock.groupMetadata(m.chat);
      const target = m.mentionedJid?.[0] || m.quoted?.sender || m.sender;
      const phone = String(target).split("@")[0];
      const img = await card.build(sock, {
        groupJid: m.chat, participant: target, ppUrl: "",
        username: "+" + phone, groupName: meta?.subject, memberCount: meta?.participants?.length || 0,
      });
      if (!img) return m.reply("❌ Gagal membuat kartu. Cek console untuk detail error.");
      await sock.sendMessage(m.chat, { image: img, caption: `Pratinjau kartu welcome${cfg.enabled ? "" : " (belum aktif — ketik " + p + "setwelcomecard on)"}` }, { quoted: m });
      return m.react("✅");
    }

    // ---- reset ----
    if (sub === "reset") {
      const had = card.reset(m.chat);
      return m.reply(had ? "✅ Pengaturan kartu welcome direset (kartu nonaktif, teks kembali bawaan)." : "ℹ️ Belum ada pengaturan kartu di grup ini.");
    }

    return m.reply(`Perintah tidak dikenal. Ketik *${p}setwelcomecard* untuk melihat daftar pengaturan.`);
  }

  Object.defineProperty(__hmExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__hmExports, "handler", { enumerable: true, get: () => handler });
  return __hmExports
})
