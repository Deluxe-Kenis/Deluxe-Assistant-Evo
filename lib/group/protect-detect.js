// Deteksi konten judol & phising (diport dari reze group-protection).
// detectJudol(text) / detectPhishing(text) -> { matched, hasLink, score, matches }
const LEET_CHAR_MAP = Object.freeze({
  0: "o",
  1: "i",
  2: "z",
  3: "e",
  4: "a",
  5: "s",
  6: "g",
  7: "t",
  8: "b",
  9: "g",
  "@": "a",
  $: "s",
  "!": "i",
  "+": "t",
});
const JUDOL_PATTERNS = [
  { pattern: /\bjud[iol]{1,4}\b/i, score: 3, label: "judi" },
  { pattern: /\bslot\b/i, score: 3, label: "slot" },
  { pattern: /\bgacor\b/i, score: 3, label: "gacor" },
  { pattern: /\bslot\s+gacor\b/i, score: 4, label: "slot gacor" },
  { pattern: /\bmax\s?win\b/i, score: 3, label: "maxwin" },
  { pattern: /\bscatter\b/i, score: 2, label: "scatter" },
  { pattern: /\btogel\b/i, score: 3, label: "togel" },
  { pattern: /\bcasino\b/i, score: 3, label: "casino" },
  { pattern: /\brtp\b/i, score: 2, label: "rtp" },
  { pattern: /\bpragmatic\b/i, score: 2, label: "pragmatic" },
  { pattern: /\bpg\s?soft\b/i, score: 2, label: "pgsoft" },
  {
    pattern: /\b(habanero|joker|spadegaming|microgaming)\b/i,
    score: 2,
    label: "provider",
  },
  { pattern: /\bjackpot\b/i, score: 2, label: "jackpot" },
  { pattern: /\bfree\s?spin\b/i, score: 2, label: "free spin" },
  { pattern: /\bspin\s?gratis\b/i, score: 2, label: "spin gratis" },
  { pattern: /\bpola\s?slot\b/i, score: 2, label: "pola slot" },
  { pattern: /\bdeposit\b/i, score: 1, label: "deposit" },
  { pattern: /\bdepo\b/i, score: 1, label: "depo" },
  { pattern: /\bwithdraw\b/i, score: 1, label: "withdraw" },
  { pattern: /\bwd\b/i, score: 1, label: "wd" },
  { pattern: /bonus\s+new\s+member/i, score: 2, label: "bonus new member" },
  {
    pattern: /bonus\s+(member|new\s*member)/i,
    score: 2,
    label: "bonus member",
  },
  { pattern: /link\s+alternatif/i, score: 2, label: "link alternatif" },
  { pattern: /bandar\s+(slot|togel|judi)/i, score: 2, label: "bandar" },
  { pattern: /\bbet\s?(kecil|besar)?\b/i, score: 1, label: "bet" },
  { pattern: /\btaruhan\b/i, score: 2, label: "taruhan" },
];
const JUDOL_COMPACT_KEYWORDS = [
  { keyword: "judi", score: 3, label: "judi" },
  { keyword: "judol", score: 3, label: "judol" },
  { keyword: "slot", score: 3, label: "slot" },
  { keyword: "gacor", score: 3, label: "gacor" },
  { keyword: "slotgacor", score: 4, label: "slot gacor" },
  { keyword: "maxwin", score: 3, label: "maxwin" },
  { keyword: "scatter", score: 2, label: "scatter" },
  { keyword: "togel", score: 3, label: "togel" },
  { keyword: "casino", score: 3, label: "casino" },
  { keyword: "rtp", score: 2, label: "rtp" },
  { keyword: "pragmatic", score: 2, label: "pragmatic" },
  { keyword: "pgsoft", score: 2, label: "pgsoft" },
  { keyword: "jackpot", score: 2, label: "jackpot" },
  { keyword: "freespin", score: 2, label: "free spin" },
  { keyword: "spingratis", score: 2, label: "spin gratis" },
  { keyword: "polaslot", score: 2, label: "pola slot" },
  { keyword: "bonusmember", score: 2, label: "bonus member" },
  { keyword: "bonusnewmember", score: 2, label: "bonus new member" },
  { keyword: "linkalternatif", score: 2, label: "link alternatif" },
  { keyword: "bandarslot", score: 2, label: "bandar slot" },
  { keyword: "bandartogel", score: 2, label: "bandar togel" },
  { keyword: "bandarjudi", score: 2, label: "bandar judi" },
];
const PHISHING_PATTERNS = [
  { pattern: /klik\s+(link|tautan)/i, score: 2, label: "klik link" },
  { pattern: /(tap|tekan)\s+(link|tautan)/i, score: 2, label: "tap link" },
  {
    pattern: /verifikasi\s+(akun|nomor|rekening|wallet|email|data)/i,
    score: 3,
    label: "verifikasi",
  },
  {
    pattern:
      /(login|log\s?in|signin|sign\s?in)\s+(disini|di\s+sini|sekarang|ulang)/i,
    score: 3,
    label: "login",
  },
  { pattern: /masuk\s+(disini|di\s+sini)/i, score: 2, label: "masuk" },
  {
    pattern: /\b(otp|pin|password|passcode|kode\s?otp|kode\s?verifikasi)\b/i,
    score: 2,
    label: "credential",
  },
  {
    pattern: /akun\s+(dibatasi|terblokir|bermasalah|expired|kedaluwarsa)/i,
    score: 2,
    label: "akun",
  },
  {
    pattern: /klaim\s+(hadiah|saldo|voucher|bonus)/i,
    score: 2,
    label: "klaim",
  },
  {
    pattern: /(saldo|dana|ovo|gopay|shopeepay)\s+(gratis|kaget|masuk)/i,
    score: 2,
    label: "saldo",
  },
  { pattern: /hadiah\s+(gratis|menarik|langsung)/i, score: 1, label: "hadiah" },
  { pattern: /cek\s+(resi|paket|rekening)/i, score: 1, label: "cek" },
  { pattern: /reset\s+(password|akun)/i, score: 3, label: "reset" },
  { pattern: /pulihkan\s+akun/i, score: 3, label: "pulihkan akun" },
  {
    pattern: /update\s+(akun|rekening|wallet|data)/i,
    score: 2,
    label: "update akun",
  },
  {
    pattern: /konfirmasi\s+(akun|identitas|rekening|data)/i,
    score: 2,
    label: "konfirmasi",
  },
  { pattern: /isi\s+form(ulir)?/i, score: 2, label: "form" },
  { pattern: /akses\s+(sekarang|link)/i, score: 1, label: "akses" },
  { pattern: /hadiah\s+menanti/i, score: 1, label: "hadiah menanti" },
];
const PHISHING_COMPACT_KEYWORDS = [
  { keyword: "kliklink", score: 2, label: "klik link" },
  { keyword: "kliktautan", score: 2, label: "klik tautan" },
  { keyword: "taplink", score: 2, label: "tap link" },
  { keyword: "tekanlink", score: 2, label: "tekan link" },
  { keyword: "verifikasiakun", score: 3, label: "verifikasi akun" },
  { keyword: "verifikasinomor", score: 3, label: "verifikasi nomor" },
  { keyword: "verifikasirekening", score: 3, label: "verifikasi rekening" },
  { keyword: "verifikasiwallet", score: 3, label: "verifikasi wallet" },
  { keyword: "loginsekarang", score: 3, label: "login sekarang" },
  { keyword: "logindisini", score: 3, label: "login disini" },
  { keyword: "masukdisini", score: 2, label: "masuk disini" },
  { keyword: "kodeotp", score: 2, label: "kode otp" },
  { keyword: "kodeverifikasi", score: 2, label: "kode verifikasi" },
  { keyword: "resetpassword", score: 3, label: "reset password" },
  { keyword: "resetakun", score: 3, label: "reset akun" },
  { keyword: "pulihkanakun", score: 3, label: "pulihkan akun" },
  { keyword: "klaimhadiah", score: 2, label: "klaim hadiah" },
  { keyword: "klaimsaldo", score: 2, label: "klaim saldo" },
  { keyword: "klaimbonus", score: 2, label: "klaim bonus" },
  { keyword: "saldogratis", score: 2, label: "saldo gratis" },
  { keyword: "saldokaget", score: 2, label: "saldo kaget" },
  { keyword: "updateakun", score: 2, label: "update akun" },
  { keyword: "updaterekening", score: 2, label: "update rekening" },
  { keyword: "konfirmasiakun", score: 2, label: "konfirmasi akun" },
  { keyword: "konfirmasiidentitas", score: 2, label: "konfirmasi identitas" },
  { keyword: "isiform", score: 2, label: "isi form" },
];
const SHORTENER_PATTERN =
  /(?:bit\.ly|tinyurl\.com|cutt\.ly|s\.id|t\.co|goo\.gl|is\.gd|rebrand\.ly|linktr\.ee)\//i;
const IP_URL_PATTERN =
  /(?:https?:\/\/)?(?:\d{1,3}\.){3}\d{1,3}(?::\d+)?(?:\/|\b)/i;
const AT_IN_URL_PATTERN = /https?:\/\/[^\s/]+@[^\s]+/i;
const PUNYCODE_PATTERN = /xn--[a-z0-9-]+/i;

const ALL_LINK_PATTERN =
  /(?:(?:https?:\/\/)|(?:www\.))?[^\s<>"{}|\\^`[\]]+\.(?:com|net|org|io|id|co|cc|me|ly|gg|gl|it|tv|ru|de|fr|uk|us|info|biz|xyz|top|site|online|store|app|dev|ai|link|click|fun|space|live|world|tech|digital|cloud|pro|vip|pw|tk|ml|ga|cf|gq|club|mobi|name|asia|tel|wang|win|bid|loan|ren|ink|art|shop|life|game|news|blog|design|studio|photo|press|media|social|group|team|community|domain)(?:\/[^\s<>"{}|\\^`[\]]*)?/gi;

function containsAnyLink(text) {
  if (!text) return { hasLink: false, link: null, links: [] };
  ALL_LINK_PATTERN.lastIndex = 0;
  const matches = text.match(ALL_LINK_PATTERN);
  if (matches && matches.length > 0) {
    return { hasLink: true, link: matches[0], links: matches };
  }
  return { hasLink: false, link: null, links: [] };
}

function normalizeProtectionText(text) {
  const value = String(text || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  const mapped = [...value]
    .map((char) => LEET_CHAR_MAP[char] || char)
    .join("")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return mapped.replace(/\b(?:[a-z0-9]\s+){2,}[a-z0-9]\b/g, (fragment) =>
    fragment.replace(/\s+/g, ""),
  );
}

function buildProtectionTextVariants(text) {
  const raw = String(text || "")
    .toLowerCase()
    .trim();
  const normalized = normalizeProtectionText(text);
  const compact = normalized.replace(/[^a-z0-9]+/g, "");
  return [...new Set([raw, normalized, compact].filter(Boolean))];
}

function summarizeScoreHits(hits = []) {
  const uniqueHits = new Map();

  for (const hit of hits) {
    if (!hit?.label) continue;
    const current = uniqueHits.get(hit.label);
    if (!current || current.score < hit.score) {
      uniqueHits.set(hit.label, hit);
    }
  }

  const items = [...uniqueHits.values()];
  return {
    score: items.reduce((total, item) => total + (item.score || 0), 0),
    matches: items.map((item) => item.label),
  };
}

function scorePatterns(text, patterns = []) {
  const variants = Array.isArray(text)
    ? text.filter(Boolean)
    : [text].filter(Boolean);
  const hits = [];

  for (const item of patterns) {
    for (const variant of variants) {
      item.pattern.lastIndex = 0;
      if (item.pattern.test(variant)) {
        hits.push({
          label: item.label || item.pattern.source,
          score: item.score || 1,
        });
        break;
      }
    }
  }

  return summarizeScoreHits(hits);
}

function scoreKeywords(text, keywords = []) {
  const source = String(text || "");
  const hits = [];

  for (const item of keywords) {
    if (source.includes(item.keyword)) {
      hits.push({ label: item.label || item.keyword, score: item.score || 1 });
    }
  }

  return summarizeScoreHits(hits);
}

function detectJudol(text) {
  if (!text) return { matched: false, score: 0, matches: [] };
  const variants = buildProtectionTextVariants(text);
  const compact = variants[variants.length - 1] || "";
  const { hasLink } = containsAnyLink(text);
  const patternResult = scorePatterns(variants, JUDOL_PATTERNS);
  const compactResult = scoreKeywords(compact, JUDOL_COMPACT_KEYWORDS);
  const result = summarizeScoreHits([
    ...patternResult.matches.map((label) => ({ label, score: 0 })),
    ...compactResult.matches.map((label) => ({ label, score: 0 })),
  ]);
  const totalScore = patternResult.score + compactResult.score;
  const matched = totalScore >= 3 || (hasLink && totalScore >= 2);
  return { matched, hasLink, score: totalScore, matches: result.matches };
}

function detectPhishing(text) {
  if (!text) return { matched: false, score: 0, matches: [] };
  const variants = buildProtectionTextVariants(text);
  const compact = variants[variants.length - 1] || "";
  const { hasLink } = containsAnyLink(text);
  const patternResult = scorePatterns(variants, PHISHING_PATTERNS);
  const compactResult = scoreKeywords(compact, PHISHING_COMPACT_KEYWORDS);
  let score = patternResult.score + compactResult.score;
  const matches = [
    ...new Set([...patternResult.matches, ...compactResult.matches]),
  ];

  if (SHORTENER_PATTERN.test(text)) {
    score += 2;
    matches.push("shortener");
  }
  if (IP_URL_PATTERN.test(text)) {
    score += 2;
    matches.push("ip-url");
  }
  if (AT_IN_URL_PATTERN.test(text)) {
    score += 2;
    matches.push("url-userinfo");
  }
  if (PUNYCODE_PATTERN.test(text)) {
    score += 2;
    matches.push("punycode");
  }

  const matched = (hasLink && score >= 2) || score >= 3;
  return { matched, hasLink, score, matches: [...new Set(matches)] };
}

const _exports = { detectJudol, detectPhishing, containsAnyLink }

export default _exports
export { _exports as 'module.exports' }
