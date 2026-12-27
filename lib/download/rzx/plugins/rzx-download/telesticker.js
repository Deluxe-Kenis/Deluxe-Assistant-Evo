import { createRequire } from 'module'
import axios from 'axios'
import fs from 'fs'
import os from 'os'
import path from 'path'
import util from 'util'
import crypto from 'crypto'
import { exec } from 'child_process'
const require = createRequire(import.meta.url)

async function handler(m, { sock, text }) {
  const TOKEN = String(global.telegramStickerToken || global.telegramToken || process.env.TELEGRAM_BOT_TOKEN || '').trim()
  if (!text) return m.reply(`Format: .${m.command} <url_telegram_sticker>\nContoh: .${m.command} https://t.me/addstickers/packname`)
  if (!TOKEN) return m.reply('Fitur ini butuh token bot Telegram (dari @BotFather). Isi `global.telegramStickerToken` di settings.js atau env TELEGRAM_BOT_TOKEN.')
  await m.react('⏳')
  let JSZip, sharp
  try {
    JSZip = require('jszip')
    sharp = require('sharp')
  } catch (e) {
    return m.reply('Modul jszip atau sharp belum terinstal. Jalankan: npm i jszip sharp')
  }
  const execPromise = util.promisify(exec)
  const url = String(text).trim();
                  if (!url.match(/(https:\/\/t.me\/addstickers\/)/gi)) {
                      return m.reply("❌ URL tidak valid! Format: https://t.me/addstickers/packname");
                  }

                  function sha256(buffer) {
                      return crypto.createHash("sha256").update(buffer).digest();
                  }

                  function toB64Url(buffer) {
                      return Buffer.from(buffer)
                          .toString("base64")
                          .replace(/\+/g, "-")
                          .replace(/\//g, "_")
                          .replace(/=+$/g, "");
                  }

                  async function makeTrayWebp(buffer) {
                      return await sharp(buffer, { animated: false })
                          .resize(252, 252, { fit: "cover" })
                          .webp()
                          .toBuffer();
                  }

                  async function makeThumbnailJpeg(buffer) {
                      return await sharp(buffer).resize(252, 252, { fit: "cover" }).jpeg().toBuffer();
                  }

                  async function uploadToServer(
                      conn,
                      buffer,
                      { hkdf, mediaPath, mediaKey = crypto.randomBytes(32) }
                  ) {
                      const expanded = Buffer.from(
                          crypto.hkdfSync("sha256", mediaKey, Buffer.alloc(32), Buffer.from(hkdf), 112)
                      );
                      const iv = expanded.subarray(0, 16);
                      const cipherKey = expanded.subarray(16, 48);
                      const macKey = expanded.subarray(48, 80);
                      const cipher = crypto.createCipheriv("aes-256-cbc", cipherKey, iv);
                      const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
                      const mac = crypto
                          .createHmac("sha256", macKey)
                          .update(iv)
                          .update(encrypted)
                          .digest()
                          .subarray(0, 10);
                      const encBuffer = Buffer.concat([encrypted, mac]);
                      const fileSha256 = sha256(buffer);
                      const fileEncSha256 = sha256(encBuffer);
                      const iq = await conn.query({
                          tag: "iq",
                          attrs: {
                              id: conn.generateMessageTag?.() ?? Date.now().toString(),
                              to: "s.whatsapp.net",
                              type: "set",
                              xmlns: "w:m"
                          },
                          content: [{ tag: "media_conn", attrs: {} }]
                      });
                      const mediaConn = iq.content?.find((v) => v.tag === "media_conn");
                      if (!mediaConn) throw new Error("media_conn tidak ditemukan");
                      const auth = mediaConn.attrs?.auth;
                      if (!auth) throw new Error("auth media_conn tidak ditemukan");
                      const hosts = (mediaConn.content || [])
                          .filter((v) => v.tag === "host")
                          .map((v) => v.attrs?.hostname)
                          .filter(Boolean);
                      if (!hosts.length) throw new Error("host upload tidak ditemukan");
                      const token = encodeURIComponent(
                          fileEncSha256
                              .toString("base64")
                              .replace(/\+/g, "-")
                              .replace(/\//g, "_")
                              .replace(/=+$/g, "")
                      );
                      let lastError;
                      for (const host of hosts) {
                          try {
                              const json = await new Promise((resolve, reject) => {
                                  const url = new URL(
                                      `https://${host}${mediaPath}/${token}?auth=${encodeURIComponent(auth)}&token=${token}`
                                  );
                                  const req = https.request(
                                      {
                                          hostname: url.hostname,
                                          port: 443,
                                          path: url.pathname + url.search,
                                          method: "POST",
                                          headers: {
                                              Origin: "https://web.whatsapp.com",
                                              Referer: "https://web.whatsapp.com/",
                                              "Content-Type": "application/octet-stream",
                                              "Content-Length": encBuffer.length
                                          }
                                      },
                                      (res) => {
                                          let body = "";
                                          res.on("data", (c) => (body += c));
                                          res.on("end", () => {
                                              if (res.statusCode < 200 || res.statusCode >= 300)
                                                  return reject(
                                                      new Error(`Upload gagal ${res.statusCode}: ${body}`)
                                                  );
                                              try {
                                                  resolve(JSON.parse(body));
                                              } catch {
                                                  reject(new Error(`Response bukan JSON: ${body}`));
                                              }
                                          });
                                      }
                                  );
                                  req.on("error", reject);
                                  req.write(encBuffer);
                                  req.end();
                              });
                              const directPath =
                                  json.direct_path ?? json.directPath ?? json.url ?? json.path;
                              if (!directPath) throw new Error("directPath tidak ditemukan");
                              return {
                                  mediaKey,
                                  fileLength: buffer.length,
                                  fileSha256,
                                  fileEncSha256,
                                  directPath,
                                  ...json
                              };
                          } catch (e) {
                              lastError = e;
                          }
                      }
                      throw lastError ?? new Error("Semua host upload gagal");
                  }

                  addLimit(m.sender, global.isPrem(m.sender), isCreator);
                  await sock.sendMessage(m.chat, { react: { text: "⏳", key: m.key } });
                  m.reply('⏳ Sedang memproses sticker pack...');

                  try {
                      const packName = url.replace("https://t.me/addstickers/", "");
                      const response = await axios.get(
                          `https://api.telegram.org/bot${TOKEN}/getStickerSet?name=${encodeURIComponent(packName)}`,
                          { headers: { "User-Agent": "GoogleBot" } }
                      );

                      const stickers = response.data.result.stickers;
                      const isAnimated = response.data.result.is_animated || false;
                      const isVideo = stickers.length > 0 && stickers[0].is_video === true;

                      if (!stickers || stickers.length === 0) {
                          return m.reply("❌ Sticker pack tidak ditemukan atau kosong.");
                      }

                      const tmpDir = path.join(os.tmpdir(), "reze-telesticker");
                      if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });

                      const packData = [];

                      for (let i = 0; i < stickers.length; i++) {
                          try {
                              const fileId = stickers[i].file_id;
                              const fileResponse = await axios.get(
                                  `https://api.telegram.org/bot${TOKEN}/getFile?file_id=${fileId}`
                              );
                              const filePath = fileResponse.data.result.file_path;
                              const stickerUrl = `https://api.telegram.org/file/bot${TOKEN}/${filePath}`;

                              const isWebm = filePath.endsWith(".webm");
                              let finalBuffer;

                              if (isWebm) {
                                  const videoRes = await axios.get(stickerUrl, {
                                      responseType: "arraybuffer"
                                  });
                                  const inputPath = path.join(tmpDir, `input_${Date.now()}_${i}.webm`);
                                  const outputPath = path.join(tmpDir, `output_${Date.now()}_${i}.webp`);

                                  fs.writeFileSync(inputPath, Buffer.from(videoRes.data));
                                  await execPromise(
                                      `ffmpeg -i "${inputPath}" -vf "scale=512:512:force_original_aspect_ratio=increase,crop=512:512" -c:v libwebp -lossless 0 -q:v 80 -loop 0 -an "${outputPath}" -y`
                                  );

                                  finalBuffer = fs.readFileSync(outputPath);
                                  fs.unlinkSync(inputPath);
                                  fs.unlinkSync(outputPath);
                              } else {
                                  const imgRes = await axios.get(stickerUrl, {
                                      responseType: "arraybuffer"
                                  });
                                  finalBuffer = Buffer.from(imgRes.data);
                              }

                              packData.push({
                                  buffer: finalBuffer,
                                  ext: "webp",
                                  mimetype: "image/webp",
                                  isAnimated: isAnimated || isVideo,
                                  isLottie: false
                              });
                          } catch (err) {
                              continue;
                          }
                      }

                      if (packData.length === 0) {
                          return m.reply("❌ Gagal memproses semua sticker dari pack ini.");
                      }

                      const zip = new JSZip();
                      const stickersMetadata = [];

                      for (const item of packData) {
                          const fileName = `${toB64Url(sha256(item.buffer))}.${item.ext}`;
                          zip.file(fileName, item.buffer);
                          stickersMetadata.push({
                              fileName,
                              isAnimated: item.isAnimated,
                              emojis: [""],
                              accessibilityLabel: "",
                              isLottie: item.isLottie,
                              mimetype: item.mimetype
                          });
                      }

                      const trayIconFileName = "tray_icon.webp";
                      const traySource = packData.find((v) => !v.isLottie)?.buffer;
                      const trayBuffer = traySource ? await makeTrayWebp(traySource) : packData[0].buffer;

                      zip.file(trayIconFileName, trayBuffer);

                      const archive = await zip.generateAsync({ type: "nodebuffer", compression: "STORE" });
                      const packUpload = await uploadToServer(sock, archive, {
                          hkdf: "WhatsApp Sticker Pack Keys",
                          mediaPath: "/mms/sticker-pack"
                      });

                      const thumbnailBuffer = await makeThumbnailJpeg(trayBuffer);
                      const thumbUpload = await uploadToServer(sock, thumbnailBuffer, {
                          hkdf: "WhatsApp Sticker Pack Thumbnail Keys",
                          mediaPath: "/mms/thumbnail-sticker-pack",
                          mediaKey: packUpload.mediaKey
                      });

                      await sock.relayMessage(
                          m.chat,
                          {
                              messageContextInfo: { messageSecret: crypto.randomBytes(32) },
                              stickerPackMessage: {
                                  stickerPackId: "Pack_" + crypto.randomBytes(8).toString("hex"),
                                  name: global.packname,
                                  publisher: global.packname,
                                  packDescription: global.packname,
                                  stickers: stickersMetadata,
                                  fileLength: packUpload.fileLength,
                                  fileSha256: packUpload.fileSha256,
                                  fileEncSha256: packUpload.fileEncSha256,
                                  mediaKey: packUpload.mediaKey,
                                  directPath: packUpload.directPath,
                                  mediaKeyTimestamp: Math.floor(Date.now() / 1000),
                                  stickerPackSize: packUpload.fileLength,
                                  stickerPackOrigin: 2,
                                  trayIconFileName,
                                  thumbnailDirectPath: thumbUpload.directPath,
                                  thumbnailSha256: thumbUpload.fileSha256,
                                  thumbnailEncSha256: thumbUpload.fileEncSha256,
                                  thumbnailHeight: 252,
                                  thumbnailWidth: 252,
                                  imageDataHash: thumbUpload.fileSha256.toString("base64")
                              }
                          },
                          { quoted: m }
                      );

                      await sock.sendMessage(m.chat, { react: { text: "✅", key: m.key } });
                  } catch (error) {
                      await sock.sendMessage(m.chat, { react: { text: "❌", key: m.key } });
                      m.reply('Gagal memproses sticker pack.');
                  }

}
handler.command = ['telesticker']
export default handler
