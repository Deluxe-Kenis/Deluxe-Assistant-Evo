// cr: haimiya md saca
// group/setwelcome — satu file: metadata + kode fitur (gabungan dari engine3/plugins/group/setwelcome.js)
const __hm = require("../../haimiya/lib/adapter/e3.js")
const __meta = {
  "name": "setwelcome",
  "command": [
    "setwelcome",
    "customwelcome"
  ],
  "category": "group",
  "desc": "Set custom welcome message",
  "usage": ".setwelcome <pesan>",
  "owner": false,
  "group": true,
  "private": false,
  "premium": false,
  "admin": true,
  "botAdmin": false,
  "cooldown": 5,
  "energi": 0,
  "needs": {
    "apikeys": [],
    "scrapers": [],
    "assets": []
  }
}
const __vdir = require('path').join(__dirname, "../../lib/ext/plugins/group").split('\\').join('/')
module.exports = __hm.plugin("group/setwelcome", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/setwelcome.js'
  const __hmExports = {};
  const { getDatabase } = require("../../haimiya/lib/ext/src/lib/haimiya-database.js");
  const pluginConfig = {
    name: "setwelcome",
    alias: ["customwelcome"],
    category: "group",
    description: "Set custom welcome message",
    usage: ".setwelcome <pesan>",
    example: ".setwelcome Halo {user}, selamat datang di {group}!",
    isOwner: false,
    isPremium: false,
    isGroup: true,
    isPrivate: false,
    isAdmin: true,
    cooldown: 5,
    energi: 0,
    isEnabled: true,
  };
  
  async function handler(m, { sock }) {
    const db = getDatabase();
    const wimg = require("../../haimiya/lib/welcomeimg.js");
    const text = (m.fullArgs?.trim() || m.args.join(" ") || "").trim();
    const current = db.getGroup(m.chat) || {};

    // hapus gambar: .setwelcome hapusgambar
    if (/^(hapusgambar|delimg|noimg)$/i.test(text)) {
      const had = wimg.clear(m.chat);
      db.setGroup(m.chat, { welcomeImage: "" });
      db.save();
      return m.reply(had ? "✅ Gambar welcome dihapus." : "ℹ️ Grup ini belum punya gambar welcome.");
    }

    // gambar: kirim gambar dengan caption .setwelcome <pesan>, atau reply gambar lalu .setwelcome <pesan>
    const imgSrc = m.isImage ? m : m.quoted?.isImage ? m.quoted : null;
    let imgSaved = false;
    if (imgSrc) {
      let buf = null;
      try { buf = await imgSrc.download(); } catch {}
      if (!buf || !buf.length) return m.reply("❌ Gagal mengunduh gambar, coba kirim ulang gambarnya.");
      wimg.save(m.chat, buf);
      imgSaved = true;
    }

    if (!text && !imgSaved) {
      return m.reply(
        `📝 *sᴇᴛ ᴡᴇʟᴄᴏᴍᴇ*\n\n` +
          `╭┈┈⬡「 📋 *ᴘʟᴀᴄᴇʜᴏʟᴅᴇʀ* 」\n` +
          `┃ ◦ \`{user}\` - Nama member\n` +
          `┃ ◦ \`{number}\` - Nomor member\n` +
          `┃ ◦ \`{group}\` - Nama grup\n` +
          `┃ ◦ \`{desc}\` - Deskripsi grup\n` +
          `┃ ◦ \`{count}\` - Jumlah member\n` +
          `┃ ◦ \`{owner}\` - Nama owner grup\n` +
          `┃ ◦ \`{date}\` - Tanggal (DD/MM/YYYY)\n` +
          `┃ ◦ \`{time}\` - Waktu (HH:mm WIB)\n` +
          `┃ ◦ \`{day}\` - Hari (Senin, Selasa, dll)\n` +
          `┃ ◦ \`{bot}\` - Nama bot\n` +
          `┃ ◦ \`{prefix}\` - Prefix bot\n` +
          `╰┈┈⬡\n\n` +
          `\`Contoh:\`\n` +
          `\`${m.prefix}setwelcome Halo {user}! 👋\`\n` +
          `\`Selamat datang di {group} pada {day}, {date}\`\n\n` +
          `🖼️ *Pakai gambar:* kirim gambar dengan caption \`${m.prefix}setwelcome <pesan>\`, ` +
          `atau reply gambar lalu ketik \`${m.prefix}setwelcome <pesan>\`.\n` +
          `Hapus gambar: \`${m.prefix}setwelcome hapusgambar\``,
      );
    }

    const patch = { welcome: true };
    if (text) patch.welcomeMsg = text;
    if (imgSaved) patch.welcomeImage = "1";
    db.setGroup(m.chat, patch);
    db.save();

    m.react("✅");

    const shown = text || current.welcomeMsg || "(pesan bawaan)";
    await m.reply(
      `✅ Welcome berhasil di set${imgSaved ? " (dengan gambar 🖼️)" : ""} menjadi *${shown}*\nMau reset? ketik ${m.prefix}resetwelcome`,
    );
  }
  
  
  
  Object.defineProperty(__hmExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__hmExports, "handler", { enumerable: true, get: () => handler });
  return __hmExports
})
