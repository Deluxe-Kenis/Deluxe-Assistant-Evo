import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
import axios from 'axios'

const BROWSER_UA =
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Safari/537.36";

function formatDuration(dur) {
    if (typeof dur === "number" && Number.isFinite(dur) && dur > 0) {
        const totalSec = dur > 10000 ? Math.round(dur / 1000) : Math.round(dur);
        const mins = Math.floor(totalSec / 60);
        const secs = totalSec % 60;
        return `${mins}:${String(secs).padStart(2, "0")}`;
    }
    if (typeof dur === "string" && dur.trim()) {
        const trimmed = dur.trim();
        if (/^\d+$/.test(trimmed)) return formatDuration(Number(trimmed));
        return trimmed;
    }
    return "Unknown";
}

function isValidAudioDownloadUrl(url) {
    return (
        typeof url === "string" &&
        /^https?:\/\//i.test(url.trim()) &&
        !/^https?:\/\/(?:open\.)?spotify\.com\//i.test(url.trim())
    );
}

function normalizeTrackItem(item) {
    if (!item || typeof item !== "object") return null;
    const title = item.title || item.name || "";
    const artist =
        item.artist ||
        (Array.isArray(item.artists) ? item.artists.filter(Boolean).join(", ") : "") ||
        "Spotify Artist";
    const url =
        item.url ||
        item.external_urls?.spotify ||
        (item.id ? `https://open.spotify.com/track/${item.id}` : "");
    const thumbnail = item.thumbnail || item.cover_url || item.image || "";
    const duration = formatDuration(item.duration ?? item.duration_ms);
    if (!title || !url) return null;
    return { title, artist, duration, thumbnail, url };
}

async function searchSpotifyTracks(query, { rzxUrl, rzxKey } = {}) {
    const cleanQuery = String(query || "").trim();
    if (!cleanQuery) return [];

    const baseUrl = String(rzxUrl || global.api?.rzx?.url || "https://api-diezy.clutch.ai.id").replace(
        /\/$/,
        ""
    );
    const apiKey = String(rzxKey || global.api?.rzx?.key || "");

    try {
        const res = await axios.get(`${baseUrl}/api/search/spotify`, {
            params: { apikey: apiKey, query: cleanQuery, type: "track" },
            timeout: 25000
        });
        const rawList = Array.isArray(res.data?.result?.data)
            ? res.data.result.data
            : Array.isArray(res.data?.result)
              ? res.data.result
              : [];
        const normalized = rawList.map(normalizeTrackItem).filter(Boolean);
        if (normalized.length > 0) return normalized;
    } catch (_) {}

    try {
        const res = await axios.get("https://spotsaver.net/api/spotify/", {
            params: { q: cleanQuery },
            headers: {
                "User-Agent": BROWSER_UA,
                Referer: "https://spotsaver.net/",
                Origin: "https://spotsaver.net"
            },
            timeout: 20000
        });
        const items = Array.isArray(res.data?.items) ? res.data.items : [];
        const normalized = items
            .map((t) =>
                normalizeTrackItem({
                    title: t.title,
                    artist: t.artist,
                    duration: t.duration,
                    thumbnail: t.thumbnail,
                    url:
                        t.url ||
                        t.spotifyUrl ||
                        (t.id ? `https://open.spotify.com/track/${t.id}` : "")
                })
            )
            .filter(Boolean);
        if (normalized.length > 0) return normalized;
    } catch (_) {}

    return [];
}

async function fetchOembedMeta(spotifyUrl) {
    try {
        const res = await axios.get("https://open.spotify.com/oembed", {
            params: { url: spotifyUrl },
            headers: { "User-Agent": BROWSER_UA },
            timeout: 10000
        });
        return {
            title: res.data?.title || "",
            thumbnail: res.data?.thumbnail_url || ""
        };
    } catch (_) {
        return { title: "", thumbnail: "" };
    }
}

async function resolveSpotifyDownload(spotifyUrl, { rzxUrl, rzxKey } = {}) {
    const cleanUrl = String(spotifyUrl || "").trim();
    const baseUrl = String(rzxUrl || global.api?.rzx?.url || "https://api-diezy.clutch.ai.id").replace(
        /\/$/,
        ""
    );
    const apiKey = String(rzxKey || global.api?.rzx?.key || "");

    let download = null;
    let title = "Spotify Track";
    let artist = "Spotify Artist";

    try {
        const { data } = await axios.get(`${baseUrl}/download/spotify`, {
            params: { apikey: apiKey, url: cleanUrl },
            timeout: 35000
        });
        if (data?.status && data?.result) {
            const cand = data.result.download || data.result.audio;
            if (isValidAudioDownloadUrl(cand)) {
                download = cand;
            }
            if (data.result.title) title = data.result.title;
            if (data.result.artist) artist = data.result.artist;
        }
    } catch (_) {}

    if (!download) {
        const meta = await fetchOembedMeta(cleanUrl);
        if (meta.title && title === "Spotify Track") title = meta.title;

        try {
            const { data } = await axios.get(`${baseUrl}/api/download/spotify-play`, {
                params: { apikey: apiKey, query: meta.title || cleanUrl },
                timeout: 30000
            });
            const cand = data?.result?.download_url || data?.result?.download || data?.result?.url;
            if (data?.status && isValidAudioDownloadUrl(cand)) {
                download = cand;
                if (data.result.title) title = data.result.title;
                if (data.result.artist) artist = data.result.artist;
            }
        } catch (_) {}
    }

    if (!download) {
        try {
            const { data } = await axios.get(`${baseUrl}/api/download/spotify-v2`, {
                params: { apikey: apiKey, url: cleanUrl },
                timeout: 25000
            });
            const cand = data?.result?.download;
            if (data?.status && isValidAudioDownloadUrl(cand)) {
                download = cand;
                if (data.result.title) title = data.result.title;
                if (data.result.artist) artist = data.result.artist;
            }
        } catch (_) {}
    }

    if (!download) {
        try {
            const yts = require("yt-search");
            const searchTerm = title !== "Spotify Track" ? `${title} official audio` : cleanUrl;
            const ytRes = await yts(searchTerm);
            const vid = ytRes?.videos?.[0];
            if (vid?.url) {
                if (artist === "Spotify Artist" && vid.author?.name) {
                    artist = vid.author.name;
                }
                const { data } = await axios.get(`${baseUrl}/download/ytmp3`, {
                    params: { apikey: apiKey, url: vid.url },
                    timeout: 35000
                });
                const cand = data?.result?.download || data?.result?.url || data?.result?.audio;
                if (data?.status && isValidAudioDownloadUrl(cand)) {
                    download = cand;
                }
            }
        } catch (_) {}
    }

    if (!download) {
        throw new Error("Gagal mengambil audio lagu Spotify");
    }

    const audioRes = await axios.get(download, {
        responseType: "arraybuffer",
        headers: { "User-Agent": BROWSER_UA },
        timeout: 120000
    });
    const buffer = Buffer.from(audioRes.data || []);
    if (!buffer.length) {
        throw new Error("File audio kosong");
    }
    const headStr = buffer.subarray(0, 200).toString("utf8").toLowerCase();
    if (headStr.includes("<!doctype html") || headStr.includes("<html")) {
        throw new Error("Server mengembalikan halaman HTML, bukan file audio");
    }

    return { buffer, download, title, artist };
}

async function fetchSpotifyLyrics(title, artist, { rzxUrl, rzxKey } = {}) {
    const baseUrl = String(rzxUrl || global.api?.rzx?.url || "https://api-diezy.clutch.ai.id").replace(
        /\/$/,
        ""
    );
    const apiKey = String(rzxKey || global.api?.rzx?.key || "");
    const q = `${title || ""} ${artist && artist !== "Spotify Artist" ? artist : ""}`.trim();
    if (!q) return null;

    try {
        const res = await axios.get(`${baseUrl}/search/spotify-lirik`, {
            params: { apikey: apiKey, title: q },
            timeout: 15000
        });
        if (res.data?.status && res.data?.result) {
            const lirikText = res.data.result.plainLyrics || res.data.result.syncedLyrics;
            if (lirikText) {
                return {
                    trackName: res.data.result.trackName || title,
                    artistName: res.data.result.artistName || artist,
                    lyrics: lirikText
                };
            }
        }
    } catch (_) {}
    return null;
}

const _exports = {
    formatDuration,
    searchSpotifyTracks,
    resolveSpotifyDownload,
    fetchSpotifyLyrics
};

export default _exports
export { _exports as 'module.exports' }
