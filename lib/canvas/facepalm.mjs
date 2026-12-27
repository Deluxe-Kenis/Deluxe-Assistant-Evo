/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : 𝘾𝙍𝙀𝘼𝙏𝙊𝙍 : @rnzdzy_
 * © : 𝙒𝙃𝘼𝙏𝙎𝘼𝙋𝙋 : wa.me/6283165835004
 * © : 𝘾𝙃𝘼𝙉𝙉𝙀𝙇 : https://whatsapp.com/channel/0029Vb91zWW2UPBL81ZqwJ39
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/

import { rbRun, rbRegister } from '../plugins.js'
import { wrapPlugin } from '../plugins.js'

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { downloadMediaMessage, getContentType } from '@whiskeysockets/baileys';
import { te } from '../plugins.js'
import axios from "axios";

const feature = async ({ rbG, rbLib }) => {
  const pluginConfig = {
    name: "facepalm",
    alias: [],
    category: "canvas",
    description: "Bikin gambar facepalm dari fotomu",
    usage: ".facepalm (reply/kirim foto)",
    example: ".facepalm",
    isOwner: false,
    isPremium: false,
    isGroup: false,
    isPrivate: false,
    cooldown: 5,
    energi: 2,
    isEnabled: true,
  };

  async function handler(m, { sock }) {
    let media = null;
    const msgObj = m.quoted?.message ? m.quoted : m;
    const type = getContentType(msgObj.message);

    if (!type || type !== "imageMessage") {
      return m.reply(`⚠️ Harap kirim atau reply foto dengan perintah \`${m.prefix}${m.command}\``);
    }
    
    await m.react("🕕");
    
    try {
      media = await downloadMediaMessage(msgObj, "buffer", {});
      if (!media) throw new Error("Gagal membaca media");

      const overlayUrl = "https://raw.githubusercontent.com/BochilGaming/games-wabot/master/src/image/facepalm.png";
      const layerBuffer = await axios.get(overlayUrl, { responseType: "arraybuffer" }).then(r => r.data);

      const avatar = await loadImage(media);
      const layer = await loadImage(Buffer.from(layerBuffer));

      const canvas = createCanvas(632, 357);
      const ctx = canvas.getContext("2d");

      ctx.fillStyle = "black";
      ctx.fillRect(0, 0, 632, 357);
      ctx.drawImage(avatar, 199, 112, 235, 235);
      ctx.drawImage(layer, 0, 0, 632, 357);

      const buffer = await canvas.encode("png");
      await sock.sendMessage(m.chat, { image: buffer, caption: "🤦‍♂️ *Facepalm*" }, { quoted: m });
      await m.react("✅");

    } catch (err) { await m.react("☢");
      m.reply(te(m.prefix, m.command, m.pushName));
    }
  }

  pluginConfig.category = 'maker'
  const __plugin = wrapPlugin(pluginConfig, handler)
  __plugin.limit = true

  __plugin.native = true
  return __plugin
}

rbRegister("maker/facepalm", feature)

let handler = (m, ctx) => rbRun("maker/facepalm", m, ctx)

handler.command = ['facepalm']
handler.help = ['.facepalm (reply/kirim foto)']
handler.tags = ['maker']
handler.description = 'Bikin gambar facepalm dari fotomu'
handler.example = '.facepalm'
handler.limit = true

export default handler
