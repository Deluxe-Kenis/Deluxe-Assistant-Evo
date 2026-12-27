/*
 * Ambil info channel WhatsApp.
 * Kenapa ada: plugin rvo membuat bot login sebagai Android, dan untuk Android WhatsApp membalas
 * query channel (MEX) dalam format BINER, bukan JSON. Baileys gagal mem-parse-nya
 * ("Failed to parse MEX response"). Di sini balasan mentahnya ditangkap lalu ID-nya dibaca langsung.
 */
import axios from 'axios'

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'

// key = kode invite (type 'invite') atau xxx@newsletter (type 'jid')
function parseRaw(buffers, type, key) {
  const texts = buffers.map((b) => b.toString('utf8'))
  // utamakan balasan yang memuat key yang kita minta (aman kalau ada query lain bersamaan)
  const match = texts.find((t) => t.includes(key))
  const text = match || (type === 'invite' && texts.length === 1 ? texts[0] : null)
  if (!text) return null
  const id = type === 'jid' ? key : (text.match(/120363\d{12}(?=@newsletter)/) || text.match(/120363\d{12}/))?.[0]
  if (!id) return null
  const invite = type === 'invite' ? key : text.match(/0029V[A-Za-z0-9]{19}/)?.[0]
  return { id: id.endsWith('@newsletter') ? id : `${id}@newsletter`, invite }
}

async function getChannel(sock, type, key) {
  const raw = []
  const capture = (node) => {
    for (const child of Array.isArray(node?.content) ? node.content : []) {
      if (child?.tag === 'result' && child.content instanceof Uint8Array) raw.push(Buffer.from(child.content))
    }
  }
  sock.ws?.on('CB:iq', capture)
  try {
    return await sock.newsletterMetadata(type, key) // kalau balasannya JSON, jalur normal ini yang dipakai
  } catch (e) {
    const parsed = parseRaw(raw, type, key)
    if (parsed) return parsed
    if (raw.length) console.error('[channel:raw]', raw.at(-1).subarray(0, 400).toString('base64'))
    throw e
  } finally {
    sock.ws?.off('CB:iq', capture)
  }
}

// nama channel dari halaman publik whatsapp.com
async function pageName(invite) {
  if (!invite) return null
  try {
    const { data } = await axios.get(`https://whatsapp.com/channel/${invite}`, { headers: { 'User-Agent': UA }, timeout: 15000 })
    const html = String(data)
    const t = html.match(/<meta[^>]+property="og:title"[^>]+content="([^"]*)"/i)?.[1] || html.match(/<title>(.*?)<\/title>/i)?.[1]
    const clean = t?.split('|')[0]
      .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
      .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
      .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
      .trim()
    return clean || null
  } catch (e) {
    console.error('[channel:title]', e?.message || e)
    return null
  }
}

const _exports = { getChannel, pageName, parseRaw }

export default _exports
export { _exports as 'module.exports' }
