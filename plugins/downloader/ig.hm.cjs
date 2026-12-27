// cr: haimiya md saca
// Port dari 'plugin baru' (igdl.js) — logika & teks output sama dengan plugin asal; dijalankan lewat lib/haimiya.js.
const S = require("../../haimiya/lib/adapter/core.js")
const axios = require('axios')

const BASE_URL = 'https://igexport.com';

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

const handler = async (m, { sock, text, args, reply, usedPrefix, command }) => {
	const botName = global.namaBot;
	const rawUrl = text || (m.quoted ? (m.quoted.text || m.quoted.caption) : '') || args[0];

	const igMatch = rawUrl?.match(/https?:\/\/(?:www\.)?instagram\.com\/(?:p|reel|reels|tv)\/[a-zA-Z0-9_\-\.]+/i);
	const targetUrl = igMatch ? igMatch[0] : null;

	if (!targetUrl) {
		return reply(
			`📸 *INSTAGRAM DOWNLOADER (IGEXPORT)*\n\n` +
			`Format:\n` +
			`• \`${usedPrefix + command} <URL Postingan / Reel Instagram>\`\n` +
			`• Atau balas pesan yang berisi tautan dengan \`${usedPrefix + command}\`\n\n` +
			`*Contoh:*\n` +
			`• \`${usedPrefix + command} https://www.instagram.com/reel/C8xyz123/\``
		);
	}

	await sock.sendMessage(m.chat, { react: { text: '⏳', key: m.key } }).catch(() => null);

	const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36';
	const isReel = /instagram\.com\/(?:reel|reels|tv)\//i.test(targetUrl);

	// sumber utama: igexport -> [{ url, isVideo, filename }]
	const viaIgexport = async () => {
		const endpoint = isReel
			? `${BASE_URL}/api/ig-reels/?url=${encodeURIComponent(targetUrl)}`
			: `${BASE_URL}/api/ig-photo/?url=${encodeURIComponent(targetUrl)}`;
		const { data } = await axios.get(endpoint, {
			headers: { 'User-Agent': UA, 'Accept': 'application/json', 'Referer': `${BASE_URL}/id/video-download/` },
			timeout: 30000
		});
		if (!data?.ok) throw new Error('Media Instagram tidak ditemukan atau akun bersifat privat.');
		if (isReel) {
			if (!data.media?.videoUrl) throw new Error('Video Reel tidak ditemukan pada respon server.');
			return [{ url: data.media.videoUrl, isVideo: true, filename: data.media?.filename || 'instagram_reel.mp4' }];
		}
		const items = (data.media?.items || []).filter(item => item?.url);
		if (!items.length) throw new Error('Tidak ada media yang dapat diunduh.');
		return items.map(i => ({ url: i.url, isVideo: i.type === 'video', filename: i.filename }));
	};

	// fallback: NexaDev -> { status, data: [{ type: 'jpg' | 'mp4' | ..., url }] }
	const viaNexa = async () => {
		const { data } = await axios.get(`https://api.nexadev.my.id/api/ig?url=${encodeURIComponent(targetUrl)}`, {
			headers: { 'User-Agent': UA, 'Accept': 'application/json' },
			timeout: 40000
		});
		const list = (Array.isArray(data?.data) ? data.data : []).filter(i => i && typeof i.url === 'string' && /^https?:\/\//.test(i.url));
		if (!data?.status || !list.length) throw new Error('Fallback NexaDev tidak mengembalikan media.');
		const seen = new Set();
		return list.filter(i => !seen.has(i.url) && seen.add(i.url)).map(i => ({
			url: i.url,
			isVideo: /mp4|video|mov|webm/i.test(String(i.type || '')),
			filename: undefined
		}));
	};

	try {
		let items, source = 'Igexport';
		try {
			items = await viaIgexport();
		} catch (e1) {
			console.error('[IGEXPORT ERROR] coba fallback NexaDev:', e1.response?.data || e1.message || e1);
			try {
				items = await viaNexa();
				source = 'NexaDev';
			} catch (e2) {
				console.error('[NEXADEV ERROR]:', e2.response?.data || e2.message || e2);
				throw e1;
			}
		}

		for (let i = 0; i < items.length; i++) {
			const item = items[i];
			const caption = items.length > 1
				? `📸 *Instagram Media* [${i + 1}/${items.length}]\n\n© ${botName}`
				: item.isVideo
					? ['🎬 *INSTAGRAM DOWNLOADER*', '─────────────────────────', `• 🌐 *Source:* ${source}`, '', `© ${botName}`].join('\n')
					: `✨ *Instagram Downloaded*\n\n© ${botName}`;

			if (item.isVideo) {
				await sock.sendMessage(m.chat, {
					video: { url: item.url },
					mimetype: 'video/mp4',
					fileName: item.filename || 'instagram.mp4',
					caption
				}, { quoted: m });
			} else {
				await sock.sendMessage(m.chat, { image: { url: item.url }, caption }, { quoted: m });
			}

			if (items.length > 1 && i < items.length - 1) {
				await delay(1200);
			}
		}

		await sock.sendMessage(m.chat, { react: { text: '✨', key: m.key } }).catch(() => null);

	} catch (e) {
		console.error('[IGEXPORT ERROR]:', e.response?.data || e.message || e);
		await sock.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => null);
		return reply(`❌ Gagal mengunduh media Instagram: ${e.message || e}`);
	}
};

handler.help = ['igdl2 <url>', 'igexport <url>'];
handler.tags = ['downloader'];
handler.command = ['igdl', 'instagram', 'ig'];
handler.limit = true;

module.exports = S.wrap(handler, {"category": "downloader", "extra": ["reels"]})
