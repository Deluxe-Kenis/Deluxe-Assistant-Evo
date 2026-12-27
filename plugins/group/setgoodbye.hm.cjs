// cr: haimiya md saca
// group/setgoodbye — satu file: metadata + kode fitur (gabungan dari engine3/plugins/group/setgoodbye.js)
const __hm = require("../../haimiya/lib/adapter/e3.js")
const __meta = {
  "name": "setgoodbye",
  "command": [
    "setgoodbye",
    "customgoodbye",
    "setbye"
  ],
  "category": "group",
  "desc": "Set custom goodbye message",
  "usage": ".setgoodbye <pesan>",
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
module.exports = __hm.plugin("group/setgoodbye", __meta, async function () {
  const __dirname = __vdir, __filename = __vdir + '/setgoodbye.js'
  const __hmExports = {};
  const { getDatabase } = require("../../haimiya/lib/ext/src/lib/haimiya-database.js");
  const pluginConfig = {
    name: "setgoodbye",
    alias: ["customgoodbye", "setbye"],
    category: "group",
    description: "Set custom goodbye message",
    usage: ".setgoodbye <pesan>",
    example: ".setgoodbye Bye {user}, sampai jumpa lagi!",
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
    const text = (m.text || m.args.join(" ") || "").trim();
    const current = db.getGroup(m.chat) || {};

    // hapus gambar: .setgoodbye hapusgambar
    if (/^(hapusgambar|delimg|noimg)$/i.test(text)) {
      const had = wimg.clear(m.chat, "goodbye");
      db.setGroup(m.chat, { goodbyeImage: "" });
      db.save();
      return m.reply(had ? "✅ Gambar goodbye dihapus." : "ℹ️ Grup ini belum punya gambar goodbye.");
    }

    // gambar: kirim gambar dengan caption .setgoodbye <pesan>, atau reply gambar lalu .setgoodbye <pesan>
    const imgSrc = m.isImage ? m : m.quoted?.isImage ? m.quoted : null;
    let imgSaved = false;
    if (imgSrc) {
      let buf = null;
      try { buf = await imgSrc.download(); } catch {}
      if (!buf || !buf.length) return m.reply("❌ Gagal mengunduh gambar, coba kirim ulang gambarnya.");
      wimg.save(m.chat, buf, "goodbye");
      imgSaved = true;
    }

    if (!text && !imgSaved) {
      return m.reply(
        `📝 *sᴇᴛ ɢᴏᴏᴅʙʏᴇ*\n\n` +
          `╭┈┈⬡「 📋 *ᴘʟᴀᴄᴇʜᴏʟᴅᴇʀ* 」\n` +
          `┃ ◦ \`{user}\` - Nama member\n` +
          `┃ ◦ \`{number}\` - Nomor member\n` +
          `┃ ◦ \`{group}\` - Nama grup\n` +
          `┃ ◦ \`{desc}\` - Deskripsi grup\n` +
          `┃ ◦ \`{count}\` - Sisa member\n` +
          `┃ ◦ \`{owner}\` - Nama owner grup\n` +
          `┃ ◦ \`{date}\` - Tanggal (DD/MM/YYYY)\n` +
          `┃ ◦ \`{time}\` - Waktu (HH:mm WIB)\n` +
          `┃ ◦ \`{day}\` - Hari (Senin, Selasa, dll)\n` +
          `┃ ◦ \`{bot}\` - Nama bot\n` +
          `┃ ◦ \`{prefix}\` - Prefix bot\n` +
          `╰┈┈⬡\n\n` +
          `\`Contoh:\`\n` +
          `\`${m.prefix}setgoodbye Bye {user}! 👋\`\n` +
          `\`Sampai jumpa lagi pada {day}, {date}\`\n\n` +
          `🖼️ *Pakai gambar:* kirim gambar dengan caption \`${m.prefix}setgoodbye <pesan>\`, atau reply gambar lalu ketik \`${m.prefix}setgoodbye <pesan>\`.\n` +
          `Hapus gambar: \`${m.prefix}setgoodbye hapusgambar\``,
      );
    }
  
    const patch = { goodbye: true, leave: true };
    if (text) patch.goodbyeMsg = text;
    if (imgSaved) patch.goodbyeImage = "1";
    db.setGroup(m.chat, patch);
    db.save();

    m.react("✅");

    const shown = text || current.goodbyeMsg || "(pesan bawaan)";
    await m.reply(
      `✅ Goodbye berhasil di set${imgSaved ? " (dengan gambar 🖼️)" : ""} menjadi *${shown}*\nMau reset? ketik ${m.prefix}resetgoodbye`,
    );
  }
  
  
  
  Object.defineProperty(__hmExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__hmExports, "handler", { enumerable: true, get: () => handler });
  return __hmExports
})
