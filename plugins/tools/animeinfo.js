// .animeinfo <id | judul>  /  .charinfo <id | nama> — detail anime / karakter dari Jikan (MyAnimeList). Versi Haimiya MD hanya ID; di sini nama juga bisa dicari.
const BASE = 'https://api.jikan.moe/v4'

async function jikan(pathname) {
  const res = await fetch(BASE + pathname, { signal: AbortSignal.timeout(20000), headers: { Accept: 'application/json' } })
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`Jikan HTTP ${res.status}`)
  return res.json()
}
const clip = (s, n) => { s = String(s || '').trim(); return s ? (s.length > n ? s.slice(0, n) + '...' : s) : '' }

export default {
  name: 'animeinfo',
  alias: ['charinfo', 'characterinfo'],
  category: 'anime',
  limit: true,
  desc: 'Detail anime / karakter dari MyAnimeList (.animeinfo 1735 atau .animeinfo Naruto, .charinfo 17)',

  async run({ sock, m, command, text, prefix, reply }) {
    const isChar = command !== 'animeinfo'
    const q = String(text || '').trim()
    if (!q) return reply(`Contoh: ${prefix}${command} ${isChar ? '17' : '1735'}\nAtau pakai nama: ${prefix}${command} ${isChar ? 'Naruto Uzumaki' : 'Naruto Shippuden'}`)
    await reply(isChar ? '⏳ Mengambil detail karakter...' : '⏳ Mengambil detail anime...')
    try {
      let d
      if (/^\d+$/.test(q)) d = (await jikan(isChar ? `/characters/${q}/full` : `/anime/${q}`))?.data
      else d = (await jikan(isChar ? `/characters?q=${encodeURIComponent(q)}&limit=1` : `/anime?q=${encodeURIComponent(q)}&limit=1&sfw=true`))?.data?.[0]
      if (!d) return reply(`❌ ${isChar ? 'Karakter' : 'Anime'} "${q}" tidak ditemukan.`)

      let caption
      if (isChar) {
        caption = `*👤 ${d.name}${d.name_kanji ? ` (${d.name_kanji})` : ''}*\n\n` +
          `*❤️ Favorit:* ${Number(d.favorites || 0).toLocaleString('id-ID')}\n` +
          (d.nicknames && d.nicknames.length ? `*Alias:* ${d.nicknames.join(', ')}\n` : '') +
          `\n*📝 Tentang Karakter:*\n${clip(d.about, 300) || 'Tidak ada deskripsi.'}\n\n🔗 *URL:* ${d.url}\n🆔 *ID:* ${d.mal_id}`
      } else {
        caption = `*✨ ${d.title}${d.title_japanese ? ` (${d.title_japanese})` : ''}*\n\n` +
          `*📊 Peringkat:* #${d.rank || 'N/A'}\n` +
          `*⭐ Skor:* ${d.score || 'N/A'} (dari ${Number(d.scored_by || 0).toLocaleString('id-ID')} suara)\n` +
          `*🎬 Tipe:* ${d.type || '-'} | *Status:* ${d.status || '-'}\n` +
          `*🎥 Episode:* ${d.episodes || 'N/A'}\n` +
          `*⏳ Durasi:* ${d.duration || '-'}\n` +
          `*🎭 Genre:* ${(d.genres || []).map((g) => g.name).join(', ') || '-'}\n\n` +
          `*📖 Sinopsis:*\n${clip(d.synopsis, 300) || 'Tidak ada sinopsis.'}\n\n🔗 *URL:* ${d.url}\n🆔 *ID:* ${d.mal_id}`
      }
      const img = d.images?.jpg?.large_image_url || d.images?.jpg?.image_url
      if (img) {
        try { return await sock.sendMessage(m.chat, { image: { url: img }, caption: caption }, { quoted: m.msg }) } catch {}
      }
      return reply(caption)
    } catch (e) {
      console.error('[animeinfo]', e.message)
      return reply('❌ Terjadi kesalahan saat menghubungi MyAnimeList. Coba lagi sebentar lagi.')
    }
  }
}
