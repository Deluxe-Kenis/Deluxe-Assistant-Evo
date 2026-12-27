// Diport dari reze (premium/kasedaiki) — premium
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import vx from '../../lib/vxcompat.js'

export default vx.plugin('premium/kasedaiki', function () {

  const __vxDef = (m) => (m && m.__esModule ? m.default : m);
  const __vxExports = {};
  const axios = __vxDef(require("axios"));
  const pluginConfig = {
    name: "kasedaiki",
    alias: ["kasedai", "aiki"],
    category: "Premium",
    description: "Kirim gambar random kasedaiki",
    usage: ".kasedaiki",
    example: ".kasedaiki",
    isOwner: false,
    isPremium: true,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 1,
    isEnabled: true,
  };
  
  async function handler(m, { sock }) {
    await m.react("💞");
  
    try {
      const response = await axios.get("https://api.ourin.my.id/api/kasedaiki", {
        responseType: "arraybuffer",
        timeout: 30000,
        headers: {
          'User-Agent': 'reze-Bot/2.0'
        }
      });
  
      const buffer = Buffer.from(response.data);
  
      await sock.sendMessage(m.chat, {
        image: buffer,
        caption: `◈ *ᴋᴀsᴇᴅᴀɪᴋɪ*\n\n> Random image dari api.vanxone.my.id\n> Enjoy darling~ ♡`
      }, { quoted: m });
  
      await m.react("✅");
    } catch (err) {
      console.error('[Kasedaiki] Error:', err.message);
      await m.react("☢");
      await m.reply(`◈ *Error Darling!*\n\n> ${err.message}\n\nCoba lagi nanti ya~ ♡`);
    }
  }
  
  
  
  Object.defineProperty(__vxExports, "config", { enumerable: true, get: () => pluginConfig });
  Object.defineProperty(__vxExports, "handler", { enumerable: true, get: () => handler });
  return __vxExports
})
