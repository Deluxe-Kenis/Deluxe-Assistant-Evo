// Shim minimal: helper media + react
export function pickMedia(m) {
  const q = m.quoted
  if (q?.isMedia && q.download) return { mtype: q.mtype, mime: q.mimetype || '', download: q.download, node: q }
  if (m.isMedia && m.download) return { mtype: m.mtype, mime: m.msg?.mimetype || '', download: m.download, node: m.msg }
  return null
}
export function pickImage(m) {
  if (m.mtype === 'imageMessage' && m.download) return { mtype: m.mtype, mime: m.msg?.mimetype || 'image/jpeg', download: m.download, node: m.msg }
  if (m.quoted?.mtype === 'imageMessage' && m.quoted.download) return { mtype: m.quoted.mtype, mime: m.quoted.mimetype || 'image/jpeg', download: m.quoted.download, node: m.quoted }
  return null
}
export async function reactTo(sock, m, emoji) {
  try { await sock.sendMessage(m.chat, { react: { text: emoji, key: m.key } }) } catch (e) {}
}
