// cr: desain kartu = Cyien Zyie (base Haimiya) — dipasang di Haimiya MD dengan tema warna yang bisa diganti (.menutema)
/**
 * neonmenu-card.js (dari richui.js v3) — kartu Rich HTML WhatsApp bergaya neon
 *
 * Dasarnya murni HTML + CSS (tanpa JavaScript) dan terbukti tampil di WhatsApp.
 * Fitur tambahan bersifat OPSIONAL (flag), supaya bisa dites satu per satu:
 *   js      → ketuk perintah = otomatis tersalin, tombol "salin semua"
 *
 * Tombol geser ‹ › dan titik kategori memakai trik CSS (radio + label), jadi
 * berfungsi walau JavaScript diblokir. Semua animasi hanya memakai transform/opacity.
 */
import _m43 from 'node:crypto'
const { randomUUID } = _m43

/** Escape teks agar aman dipakai di HTML & atribut */
function esc(s = '') {
  return String(s ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

/* Ikon vektor (inline SVG) — menggantikan emoji supaya tampil seperti gambar yang rapi */
const ICON_PATHS = {
  tools: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  game: '<rect x="2.5" y="7" width="19" height="11" rx="5.5"/><path d="M7.5 10v5M5 12.5h5"/><circle cx="15.5" cy="11.5" r="1.1" fill="currentColor"/><circle cx="18" cy="14" r="1.1" fill="currentColor"/>',
  fun: '<circle cx="12" cy="12" r="9"/><path d="M8 14.5c1 1.6 2.4 2.4 4 2.4s3-.8 4-2.4"/><circle cx="9" cy="9.7" r="1.1" fill="currentColor"/><circle cx="15" cy="9.7" r="1.1" fill="currentColor"/>',
  sticker: '<path d="M4 4.5h16V14l-6.5 6.5H4z"/><path d="M13.5 20.5V14H20"/><circle cx="8.5" cy="9.5" r="1" fill="currentColor"/><circle cx="14.5" cy="9.5" r="1" fill="currentColor"/>',
  maker: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2.1-1 1.6-2.2-.6-1.3.2-2.3 1.6-2.3H17a4 4 0 0 0 4-4c0-5-4-9.5-9-9.5z"/><circle cx="7.5" cy="11" r="1.1" fill="currentColor"/><circle cx="10.5" cy="7" r="1.1" fill="currentColor"/><circle cx="15.5" cy="7.5" r="1.1" fill="currentColor"/>',
  downloader: '<path d="M12 3.5v11M7 10.5l5 5 5-5M4.5 20h15"/>',
  group: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6"/><circle cx="17" cy="9" r="2.4"/><path d="M16.6 14.2c2.6.3 4.4 2.3 4.4 5.3"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.6" r="1.1" fill="currentColor"/>',
  ai: '<rect x="4" y="8" width="16" height="12" rx="3.2"/><path d="M12 8V4.5M9.5 4.5h5M2 13v3M22 13v3"/><circle cx="9" cy="14" r="1.3" fill="currentColor"/><circle cx="15" cy="14" r="1.3" fill="currentColor"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',
  owner: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
  crown: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2.2"/><path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H16"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',
  send: '<path d="M21 3L3 10.5l7 2.5 2.5 7z"/><path d="M10 13l11-10"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 17l.7 1.8 1.8.7-1.8.7L19 22l-.7-1.8-1.8-.7 1.8-.7z"/>',
  play: '<path d="M8 5.2v13.6L19 12z" fill="currentColor"/>',
  keyboard: '<rect x="2.5" y="6" width="19" height="12" rx="2.5"/><path d="M6.5 10h.01M10 10h.01M13.5 10h.01M17 10h.01M7.5 14h9"/>',
  image: '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.6"/><path d="M4 17l5-4.5 4 3 3-2.5 4 3.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  chip: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2.5v3M15 2.5v3M9 18.5v3M15 18.5v3M2.5 9h3M2.5 15h3M18.5 9h3M18.5 15h3"/>',
  other: '<rect x="4" y="4" width="7" height="7" rx="1.8"/><rect x="13" y="4" width="7" height="7" rx="1.8"/><rect x="4" y="13" width="7" height="7" rx="1.8"/><rect x="13" y="13" width="7" height="7" rx="1.8"/>',
};
ICON_PATHS.download = ICON_PATHS.downloader;
const ic = (name) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICON_PATHS[name] || ICON_PATHS.other}</svg>`;

/** Kupu-kupu vektor. w1 = warna sayap atas, w2 = sayap bawah (variabel CSS). */
const BUTTERFLIES = [
  { p: 'f1', d: 23, s: -3,  w: ['--a', '--b'], z: 1.0 },
  { p: 'f2', d: 28, s: -13, w: ['--b', '--a'], z: 0.8 },
  { p: 'f3', d: 20, s: -8,  w: ['--a', '--a'], z: 1.15 },
  { p: 'f1', d: 32, s: -20, w: ['--b', '--b'], z: 0.7 },
  { p: 'f2', d: 25, s: -16, w: ['--a', '--b'], z: 0.95 },
  { p: 'f3', d: 30, s: -25, w: ['--b', '--a'], z: 0.85 },
];
function butterflyHTML(count) {
  const n = Math.max(0, Math.min(BUTTERFLIES.length, Number(count) || 0));
  if (!n) return '';
  return `<div class="bfs" aria-hidden="true">${BUTTERFLIES.slice(0, n).map((b) => `
  <div class="bf" style="animation:${b.p} ${b.d}s linear ${b.s}s infinite"><svg class="bs" viewBox="0 0 40 32" style="--w1:var(${b.w[0]});--w2:var(${b.w[1]});width:${Math.round(40 * b.z)}px;height:${Math.round(32 * b.z)}px"><g class="wl"><path class="w1" d="M20 15C16 4 4 1 2 8C1 14 10 17 20 16Z"/><path class="w2" d="M20 16C12 17 5 20 7 26C9 31 16 28 20 18Z"/><path class="ol" d="M20 15C16 4 4 1 2 8C1 14 10 17 20 16C12 17 5 20 7 26C9 31 16 28 20 18"/><circle class="sp" cx="9" cy="9" r="2"/></g><g class="wr"><path class="w1" d="M20 15C24 4 36 1 38 8C39 14 30 17 20 16Z"/><path class="w2" d="M20 16C28 17 35 20 33 26C31 31 24 28 20 18Z"/><path class="ol" d="M20 15C24 4 36 1 38 8C39 14 30 17 20 16C28 17 35 20 33 26C31 31 24 28 20 18"/><circle class="sp" cx="31" cy="9" r="2"/></g><ellipse class="bd" cx="20" cy="17" rx="1.5" ry="7"/><path class="ol" d="M20 10Q18 5 15 3M20 10Q22 5 25 3"/></svg></div>`).join('')}
</div>`;
}

const toRgb = (hex) => (/^#[0-9a-f]{6}$/i.test(hex) ? [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(',') : '180,76,255');


// ── warna: dipakai untuk menggeser hue per kategori (juga oleh pemilih tema dalam kartu) ──
function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  let h = 0, sat = 0;
  if (max !== min) {
    const d = max - min;
    sat = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h *= 60;
  }
  return [h, sat, l];
}
function hslToHex(h, sat, l) {
  h = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * sat, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  const to = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`;
}
const shiftHex = (hex, deg) => {
  const [h, sat, l] = rgbToHsl(...[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));
  return hslToHex(h + deg, sat, l);
};

/** Variabel warna tema -> :root{...}. theme = { a, b, page, c1, c2, fg, mu, mu2 } (hex #rrggbb). Yang tidak valid dilewati. */
const HEX = /^#[0-9a-f]{6}$/i;
function mixHex(hex, to, t) {
  const f = (i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - t) + parseInt(to.slice(i, i + 2), 16) * t);
  return '#' + [1, 3, 5].map((i) => f(i).toString(16).padStart(2, '0')).join('');
}
function themeVars(t) {
  if (!t || !HEX.test(t.a) || !HEX.test(t.b)) return '';
  const v = { a: t.a, b: t.b, ra: toRgb(t.a), rb: toRgb(t.b), rl: toRgb(mixHex(t.a, '#ffffff', 0.4)) };
  for (const k of ['page', 'c1', 'c2', 'fg', 'mu', 'mu2']) if (HEX.test(t[k])) v[k] = t[k];
  return ':root{' + Object.entries(v).map(([k, x]) => `--${k}:${x}`).join(';') + '}';
}

const CSS = `
:root{--a:#4aa3ff;--b:#ff4d6d;--ra:74,163,255;--rb:255,77,109;--rl:150,200,255;--page:#050a14;--c1:#0f2547;--c2:#050b18;--fg:#eef5ff;--mu:#8da3c4;--mu2:#c3d4ee}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
body{margin:0;padding:12px;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--fg);background:var(--page)}
.wrap{max-width:520px;margin:0 auto}
.card{position:relative;overflow:hidden;border-radius:26px;padding:18px 16px 16px;background:linear-gradient(165deg,var(--c1),var(--c2) 70%);box-shadow:0 0 0 1px rgba(var(--ra),.5),0 0 28px rgba(var(--ra),.4),0 0 70px rgba(var(--rb),.18)}
.glow{position:absolute;border-radius:50%;pointer-events:none;opacity:.32}
.g1{width:260px;height:260px;left:-90px;top:-100px;background:radial-gradient(circle,var(--a),transparent 65%)}
.g2{width:240px;height:240px;right:-90px;bottom:-80px;background:radial-gradient(circle,var(--b),transparent 65%)}
.top{position:relative;text-align:center;padding:4px 0 12px}
.title{display:flex;justify-content:center;font-size:32px;font-weight:900;letter-spacing:3px;color:#fff;text-shadow:0 0 4px #fff,0 0 12px var(--b),0 0 28px var(--b),0 0 54px var(--a);animation:flick 7s 1.8s infinite}
.title span{display:inline-block;opacity:0;animation:rise .8s cubic-bezier(.2,.9,.3,1.3) forwards;animation-delay:calc(var(--i)*.1s)}
@keyframes rise{0%{opacity:0;transform:translateY(22px) scale(.5);filter:blur(10px)}55%{opacity:1;filter:blur(0)}100%{opacity:1;transform:none;filter:none}}
.sub{opacity:0;animation:fadeup .8s ease 1.1s forwards}
@keyframes fadeup{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.line{transform:scaleX(0);animation:draw .9s ease 1s forwards}
@keyframes draw{to{transform:scaleX(1)}}
@keyframes flick{0%,18%,22%,62%,64%,100%{opacity:1}20%,63%{opacity:.6}21%{opacity:.92}}
.sub{margin-top:6px;font-size:10px;letter-spacing:3px;padding-left:3px;text-align:center;color:var(--mu2)}
.line{position:relative;height:2px;margin:0 0 14px;background:linear-gradient(90deg,transparent,var(--a),var(--b),var(--a),transparent);box-shadow:0 0 10px var(--a),0 0 22px var(--b)}
.hello{position:relative;display:flex;align-items:center;gap:12px;padding:12px;margin-bottom:12px;border-radius:18px;background:rgba(0,0,0,.35);border:1px solid rgba(var(--rl),.22)}
.av{position:relative;flex:0 0 56px;height:56px;border-radius:50%;background:linear-gradient(135deg,var(--a),var(--b));display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:900;color:#fff;box-shadow:0 0 16px var(--a)}
.av:after{content:"";position:absolute;left:-5px;top:-5px;right:-5px;bottom:-5px;border-radius:50%;border:2px solid var(--b);opacity:.5;animation:halo 2.4s ease-out infinite}
@keyframes halo{from{transform:scale(.9);opacity:.7}to{transform:scale(1.3);opacity:0}}
.thm{display:flex;align-items:center;justify-content:center;gap:9px;flex-wrap:wrap;margin:0 0 12px;padding:9px 10px;border-radius:16px;background:rgba(0,0,0,.35);border:1px solid rgba(var(--rl),.22)}
.thm small{width:100%;text-align:center;font-size:9px;letter-spacing:1.5px;color:var(--mu)}
.sw{display:block;width:26px;height:26px;border-radius:50%;cursor:pointer;border:2px solid rgba(255,255,255,.35);-webkit-user-select:none;user-select:none}
.sw:active{transform:scale(.86)}
.av img{width:100%;height:100%;border-radius:50%;object-fit:cover;display:block}
.who{min-width:0;flex:1}
.who small{font-size:10px;color:var(--mu)}
.who b{display:block;font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 0 10px var(--a)}
.role{display:inline-block;margin-top:5px;padding:3px 10px;border-radius:20px;font-size:10px;font-weight:800;color:#12031f;background:linear-gradient(90deg,var(--a),var(--b))}
.role.o{background:linear-gradient(90deg,#ffd45e,#ff9d3d)}
.on{flex-shrink:0;display:flex;align-items:center;gap:6px;font-size:10px;font-weight:800;color:#c8ffe9}
.on i{width:7px;height:7px;border-radius:50%;background:#00ffa3;animation:blink 1.6s infinite}
@keyframes blink{50%{opacity:.25}}
.chips{display:flex;gap:8px;margin-bottom:12px}
.chip{flex:1;text-align:center;padding:9px 4px;border-radius:14px;background:rgba(255,255,255,.05);border:1px solid rgba(var(--rl),.2)}
.chip b{display:block;font-size:16px;color:#fff;text-shadow:0 0 10px var(--a),0 0 18px var(--b)}
.chip span{font-size:9px;color:var(--mu)}

/* Panel status bot: detak jantung (EKG) + metrik */
.st{position:relative;overflow:hidden;padding:12px;margin-bottom:12px;border-radius:20px;background:rgba(0,0,0,.4);border:1px solid rgba(var(--ra),.5);box-shadow:0 0 22px rgba(var(--ra),.25);--bt:1.2s}
.sth{display:flex;align-items:center;gap:12px}
.hr{position:relative;flex:0 0 46px;height:46px;display:flex;align-items:center;justify-content:center}
.hr:before{content:"";position:absolute;left:3px;top:3px;right:3px;bottom:3px;border-radius:50%;border:2px solid var(--b);opacity:0;animation:rip var(--bt) ease-out infinite}
@keyframes rip{0%{transform:scale(.6);opacity:.85}70%,100%{transform:scale(1.4);opacity:0}}
.ht{width:30px;height:30px;animation:beat var(--bt) ease-in-out infinite;filter:drop-shadow(0 0 6px var(--b))}
@keyframes beat{0%,100%{transform:scale(1)}14%{transform:scale(1.24)}28%{transform:scale(1)}42%{transform:scale(1.14)}56%{transform:scale(1)}}
.stt{flex:1;min-width:0}
.stt b{display:block;font-size:13px;letter-spacing:2px;color:#fff;text-shadow:0 0 8px var(--a)}
.stt span{display:flex;align-items:center;gap:6px;margin-top:3px;font-size:10px;font-weight:800;color:#c8ffe9}
.stt i{width:7px;height:7px;border-radius:50%;background:#00ffa3;animation:blink 1.6s infinite}
.ecg{position:relative;height:56px;margin:10px 0 10px;overflow:hidden;border-radius:12px;background-color:rgba(0,0,0,.28);background-image:linear-gradient(rgba(var(--rl),.1) 1px,transparent 1px),linear-gradient(90deg,rgba(var(--rl),.1) 1px,transparent 1px);background-size:14px 14px;-webkit-mask-image:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent);mask-image:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent)}
.ecg svg{display:block;width:200%;height:100%;animation:ecg var(--bt) linear infinite;will-change:transform}
@keyframes ecg{to{transform:translateX(-50%)}}
.ecg path{fill:none;stroke-linecap:round;stroke-linejoin:round}
.ecg .e1{stroke:var(--a);stroke-width:7;opacity:.3}
.ecg .e2{stroke:#fff;stroke-width:2.2}
.mt{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.m{padding:9px 11px;border-radius:14px;background:rgba(255,255,255,.05);border:1px solid rgba(var(--rl),.22)}
.m small{display:block;font-size:9px;letter-spacing:1.5px;color:var(--mu)}
.m b{display:block;margin-top:3px;font-size:18px;color:#fff;text-shadow:0 0 10px var(--a),0 0 18px var(--b);font-variant-numeric:tabular-nums;white-space:nowrap}
.m b em{font-style:normal;margin-left:3px;font-size:10px;color:var(--mu2);text-shadow:none}
.m span{display:inline-block;margin-top:3px;font-size:9px;color:var(--mu)}
.m .q{padding:1px 7px;border-radius:8px;font-weight:800;color:#06140e}
.q.g{background:#00ffa3}.q.y{background:#ffd45e}.q.r{background:#ff5e7e}

/* Kategori: tombol ‹ › + titik (CSS murni, tanpa JavaScript) */
.rd{position:absolute;opacity:0;pointer-events:none;width:1px;height:1px}
.stage .sl{display:none}
.stage .s0{display:block}
.sl{animation:pop .35s ease both}
@keyframes pop{from{opacity:0;transform:translateY(8px) scale(.97)}to{opacity:1;transform:none}}
.nav{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}
.nb{flex:0 0 46px;height:46px;border-radius:15px;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:900;color:#fff;background:rgba(var(--ra),.16);border:1px solid rgba(var(--ra),.65);box-shadow:0 0 14px rgba(var(--ra),.4);cursor:pointer;-webkit-user-select:none;user-select:none}
.nb:active{transform:scale(.88)}
.dots{flex:1;display:flex;flex-wrap:wrap;gap:7px;justify-content:center;align-items:center}
.dt{position:relative;display:block;width:7px;height:7px;border-radius:7px;background:rgba(255,255,255,.25);cursor:pointer}
.dt:before{content:"";position:absolute;left:-6px;top:-8px;right:-6px;bottom:-8px}
.dt.on{width:22px;background:linear-gradient(90deg,var(--sa),var(--sb));box-shadow:0 0 10px var(--sa)}
.si{position:relative;overflow:hidden;border-radius:22px;padding:20px 14px 14px;text-align:center;background-color:var(--c2);background-image:linear-gradient(165deg,rgba(var(--ra),.28),rgba(var(--rb),.16));border:1px solid rgba(var(--ra),.6);box-shadow:0 0 0 1px rgba(var(--ra),.25),0 0 24px rgba(var(--ra),.4)}
.ico{width:1em;height:1em;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;vertical-align:-.15em}
.ic{display:inline-block;animation:fl 3.2s ease-in-out infinite}
.ib{position:relative;width:66px;height:66px;border-radius:21px;display:flex;align-items:center;justify-content:center;color:#fff;background:linear-gradient(145deg,var(--sa),var(--sb));box-shadow:0 0 20px rgba(var(--ra),.6),0 8px 16px rgba(0,0,0,.4),inset 0 1px 0 rgba(255,255,255,.4),inset 0 -6px 12px rgba(0,0,0,.18)}
.ib:before{content:"";position:absolute;left:6px;right:6px;top:3px;height:42%;border-radius:16px 16px 40px 40px;background:linear-gradient(rgba(255,255,255,.35),rgba(255,255,255,0))}
.ib .ico{position:relative;width:34px;height:34px}
.role .ico{width:12px;height:12px;margin-right:3px;vertical-align:-2px}
.ca .ico{width:14px;height:14px;margin-right:6px}
@keyframes fl{50%{transform:translateY(-7px)}}
.nm{margin-top:10px;font-size:19px;font-weight:900;color:#fff;text-shadow:0 0 6px #fff,0 0 16px var(--sa),0 0 30px var(--sb)}
.ds{margin:5px auto 0;max-width:230px;font-size:11px;line-height:1.45;color:var(--mu2)}
.pk{display:flex;flex-wrap:wrap;gap:5px;justify-content:center;margin-top:10px}
.pk span{padding:3px 9px;border-radius:20px;font:700 10px ui-monospace,Menlo,Consolas,monospace;background:rgba(0,0,0,.45);border:1px solid rgba(var(--ra),.55);color:#fff}
details{margin-top:12px;text-align:left}
summary{list-style:none;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px;padding:10px 14px;border-radius:30px;font-size:12px;font-weight:800;color:#12031f;background:linear-gradient(90deg,var(--sa),var(--sb));box-shadow:0 0 16px rgba(var(--ra),.6)}
summary::-webkit-details-marker{display:none}
summary:after{content:"▾"}
details[open] summary:after{content:"▴"}
.fl{margin-top:10px}
.jsonly{display:none}
.js .jsonly{display:flex}
.ca{align-items:center;justify-content:center;margin-bottom:9px;padding:9px 12px;border-radius:13px;font-size:11px;font-weight:800;color:#fff;border:1px dashed rgba(var(--ra),.85);background:rgba(var(--ra),.16);cursor:pointer}
.it{position:relative;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 10px 9px 13px;margin-bottom:7px;border-radius:13px;background:rgba(0,0,0,.42);border:1px solid rgba(255,255,255,.08);transition:border-color .2s}
.js .it{cursor:pointer}
.it:before{content:"";position:absolute;left:0;top:16%;bottom:16%;width:3px;border-radius:3px;background:linear-gradient(var(--sa),var(--sb))}
.it:active{border-color:var(--sa)}
.tx{min-width:0;flex:1}
.n{font-size:12px;font-weight:800;color:#fff}
.tg{margin-left:6px;padding:1px 6px;border-radius:7px;font-size:8px;font-weight:800;color:#201300;background:linear-gradient(90deg,#ffd45e,#ff9d3d)}
.tg.g{background:linear-gradient(90deg,var(--a),var(--b));color:#fff}
.dev{margin:10px 0 0;padding:9px 12px;text-align:center;border-radius:14px;border:1px dashed rgba(var(--ra),.8);background:rgba(var(--ra),.12);cursor:pointer}
.dev b{display:block;font-size:11px;letter-spacing:.5px;color:var(--fg)}
.dev span{display:block;margin-top:3px;font:10px ui-monospace,Menlo,Consolas,monospace;color:var(--mu2);word-break:break-all}
.d{margin-top:2px;font-size:9px;line-height:1.4;color:var(--mu)}
.u{margin-top:4px;display:inline-block;padding:1px 7px;border-radius:7px;font:9px ui-monospace,Menlo,monospace;color:var(--fg);background:rgba(255,255,255,.08)}
.al{margin-top:3px;font:9px ui-monospace,Menlo,monospace;color:var(--mu)}
.cm{flex-shrink:0;max-width:45%;padding:6px 9px;border-radius:9px;border:1px dashed rgba(var(--ra),.85);background:rgba(var(--ra),.16);font:800 11px ui-monospace,Menlo,Consolas,monospace;color:#fff;text-shadow:0 0 8px var(--sa);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.it.done{border-color:#00ffa3;box-shadow:0 0 14px rgba(0,255,163,.45)}
.it.done .cm,.ca.done{background:#00ffa3;border-style:solid;border-color:#00ffa3;color:#03170f;text-shadow:none}
.pr{margin:12px 0 0;padding:11px 12px;border-radius:15px;text-align:center;background:linear-gradient(160deg,rgba(var(--ra),.2),rgba(var(--rb),.1));border:1px solid rgba(var(--ra),.45)}
.pr b{display:block;font-size:10px;letter-spacing:1.6px;color:#fff}
.pr .pu{display:block;margin:7px 0;padding:6px 8px;border-radius:10px;font-size:10px;font-weight:800;color:var(--a);background:rgba(0,0,0,.4);border:1px solid rgba(var(--rl),.3);word-break:break-all}
.pr .pu:active{transform:scale(.97)}
.pr p{margin:4px 0 0;font-size:9px;line-height:1.5;color:var(--mu2)}
.tip{margin:8px 0 0;text-align:center;font-size:9px;line-height:1.5;color:var(--mu)}
.foot{margin-top:10px;text-align:center;font-size:9px;letter-spacing:1px;color:var(--mu)}
.toast{position:fixed;left:50%;bottom:18px;max-width:90%;padding:10px 18px;border-radius:30px;font-size:12px;font-weight:800;color:#03170f;background:linear-gradient(90deg,#00ffa3,var(--a));box-shadow:0 0 22px rgba(0,255,163,.4);opacity:0;transform:translate(-50%,24px);transition:opacity .3s,transform .3s;pointer-events:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;z-index:9}
.toast.show{opacity:1;transform:translate(-50%,0)}
/* Halaman fitur (maks. per halaman) — CSS murni */
.pgs .pg{display:none;animation:pop .3s ease both}
.pgs .pg0{display:block}
.pgr{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px}
.pgb{flex:0 0 auto;padding:10px 14px;border-radius:30px;font-size:11px;font-weight:800;color:#fff;background:rgba(var(--ra),.16);border:1px solid rgba(var(--ra),.7);box-shadow:0 0 12px rgba(var(--ra),.4);cursor:pointer;-webkit-user-select:none;user-select:none;white-space:nowrap}
.pgb:active{transform:scale(.92)}
.pgi{text-align:center;line-height:1.25}
.pgi b{display:block;font-size:14px;color:#fff;text-shadow:0 0 8px var(--sa)}
.pgi small{font-size:9px;color:var(--mu)}

/* Uptime hidup + pengukur (gauge) */
.upn{margin:10px 0 0;padding:11px 10px 10px;border-radius:16px;background:linear-gradient(160deg,rgba(var(--ra),.2),rgba(var(--rb),.1));border:1px solid rgba(var(--ra),.45)}
.upn>small{display:flex;align-items:center;justify-content:center;gap:6px;font-size:9px;letter-spacing:2px;color:var(--mu2)}
.upn>small .ico{width:12px;height:12px}
.ut{display:grid;grid-template-columns:repeat(4,1fr);gap:7px;margin-top:8px}
.u1{position:relative;padding:9px 0 7px;text-align:center;border-radius:13px;background:rgba(0,0,0,.45);border:1px solid rgba(var(--rl),.2);overflow:hidden}
.u1:before{content:"";position:absolute;left:0;right:0;top:0;height:46%;background:linear-gradient(rgba(255,255,255,.08),rgba(255,255,255,0))}
.u1 b{position:relative;display:block;font-size:24px;line-height:1;font-weight:900;color:#fff;font-variant-numeric:tabular-nums;text-shadow:0 0 10px var(--a),0 0 22px var(--b)}
.u1 small{position:relative;display:block;margin-top:5px;font-size:8px;letter-spacing:1.5px;color:var(--mu)}
.u1.sc b{animation:tk 1s steps(1) infinite}
@keyframes tk{0%{opacity:1}92%{opacity:1}100%{opacity:.78}}
.since{margin-top:8px;text-align:center;font-size:9px;color:var(--mu)}
.gg{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px}
.g{position:relative;padding:9px 4px 8px;text-align:center;border-radius:15px;background:rgba(255,255,255,.05);border:1px solid rgba(var(--rl),.22)}
.gr{position:relative;width:62px;height:62px;margin:0 auto}
.gr svg{display:block;width:62px;height:62px;overflow:visible}
.gr .gt{fill:none;stroke:rgba(255,255,255,.12);stroke-width:3.4}
.gr .gv{fill:none;stroke-width:3.4;stroke-linecap:round;filter:drop-shadow(0 0 3px currentColor)}
.g.g .gv{stroke:#00ffa3;color:#00ffa3}.g.y .gv{stroke:#ffd45e;color:#ffd45e}.g.r .gv{stroke:#ff5e7e;color:#ff5e7e}
.gr b{position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);font-size:13px;font-weight:900;color:#fff;font-variant-numeric:tabular-nums}
.gr b em{font-style:normal;font-size:8px;color:var(--mu2);margin-left:1px}
.g>small{display:block;margin-top:6px;font-size:9px;letter-spacing:1.6px;color:var(--mu2)}
.g>span{display:block;margin-top:2px;font-size:9px;color:var(--mu)}
.inf{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin-top:10px}
.inf span{padding:3px 9px;border-radius:20px;font-size:9px;color:var(--mu2);background:rgba(0,0,0,.4);border:1px solid rgba(var(--rl),.2)}
.wk{display:flex;align-items:center;justify-content:center;gap:6px;margin-top:8px;font-size:10px;font-weight:800;color:#c8ffe9}
.wk .ico{width:13px;height:13px;color:var(--a)}
.wk b{font-variant-numeric:tabular-nums;color:#fff}
/* Tombol cepat */
.qk{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px}
.qb{display:flex;flex-direction:column;align-items:center;gap:5px;padding:10px 4px 9px;border-radius:15px;font-size:10px;font-weight:800;color:#fff;background:linear-gradient(160deg,rgba(var(--ra),.28),rgba(var(--rb),.14));border:1px solid rgba(var(--ra),.55);box-shadow:0 0 14px rgba(var(--ra),.28);cursor:pointer;-webkit-user-select:none;user-select:none}
.qb .ico{width:20px;height:20px;color:var(--a);filter:drop-shadow(0 0 5px var(--a))}
.qb:active{transform:scale(.93)}
/* Baris fitur: ketuk = jalan */
.pl{flex:0 0 32px;height:32px;border-radius:11px;display:flex;align-items:center;justify-content:center;color:#fff;background:linear-gradient(145deg,var(--sa),var(--sb));box-shadow:0 0 12px rgba(var(--ra),.55),inset 0 1px 0 rgba(255,255,255,.35)}
.pl .ico{width:14px;height:14px;margin-left:1px}
.it{gap:10px;padding:9px 10px;margin-bottom:8px}
.it:before{display:none}
.it:active{transform:scale(.985);border-color:var(--sa);box-shadow:0 0 14px rgba(var(--ra),.45)}
.it.done .pl{background:#00ffa3;color:#03170f;box-shadow:0 0 14px rgba(0,255,163,.6)}
.cm{max-width:38%;padding:4px 8px;font-size:10px}
.tg.i{background:rgba(var(--ra),.25);color:#fff;border:1px solid rgba(var(--ra),.7)}
.si .ds{max-width:260px}

/* Kupu-kupu terbang (ikon vektor, bukan emoji). Hanya transform → ringan */
.bfs{position:absolute;left:0;top:0;right:0;bottom:0;z-index:6;pointer-events:none;overflow:hidden}
.bf{position:absolute;left:0;top:0;width:100%;height:100%;will-change:transform}
.bs{position:absolute;left:0;top:0;overflow:visible;animation:bob 2.4s ease-in-out infinite alternate}
@keyframes bob{from{transform:translateY(-5px) rotate(-14deg)}to{transform:translateY(5px) rotate(14deg)}}
.bs .wl,.bs .wr{transform-origin:20px 16px;animation:flap .3s ease-in-out infinite alternate}
@keyframes flap{from{transform:scaleX(1)}to{transform:scaleX(.18)}}
.bs .w1{fill:var(--w1)}
.bs .w2{fill:var(--w2)}
.bs .ol{fill:none;stroke:rgba(255,255,255,.75);stroke-width:1}
.bs .sp{fill:#fff;opacity:.65}
.bs .bd{fill:#fff}
@keyframes f1{0%{transform:translate(-10%,72%);animation-timing-function:ease-in-out}18%{transform:translate(22%,50%);animation-timing-function:ease-in-out}38%{transform:translate(48%,68%);animation-timing-function:ease-in-out}60%{transform:translate(78%,34%);animation-timing-function:ease-in-out}80%{transform:translate(52%,12%);animation-timing-function:ease-in-out}100%{transform:translate(108%,40%)}}
@keyframes f2{0%{transform:translate(108%,20%);animation-timing-function:ease-in-out}22%{transform:translate(76%,44%);animation-timing-function:ease-in-out}44%{transform:translate(40%,28%);animation-timing-function:ease-in-out}66%{transform:translate(18%,58%);animation-timing-function:ease-in-out}84%{transform:translate(46%,84%);animation-timing-function:ease-in-out}100%{transform:translate(-10%,66%)}}
@keyframes f3{0%{transform:translate(30%,104%);animation-timing-function:ease-in-out}20%{transform:translate(12%,76%);animation-timing-function:ease-in-out}40%{transform:translate(44%,52%);animation-timing-function:ease-in-out}60%{transform:translate(70%,70%);animation-timing-function:ease-in-out}80%{transform:translate(88%,30%);animation-timing-function:ease-in-out}100%{transform:translate(62%,-8%)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}.title span,.sub,.line{opacity:1!important;transform:none!important}.bfs{display:none}}
`;

/* Skrip kecil (hanya disisipkan bila flag js aktif) */
const JS = `
(function(){
var d=document,r=d.documentElement;r.className+=' js';
var tt=d.getElementById('toast'),tm;
function note(m){if(!tt)return;tt.textContent=m;tt.className='toast show';clearTimeout(tm);tm=setTimeout(function(){tt.className='toast'},1600)}
function fb(x,ok){var t=d.createElement('textarea');t.value=x;t.setAttribute('readonly','');t.style.cssText='position:fixed;top:0;left:0;opacity:0';d.body.appendChild(t);t.select();try{t.setSelectionRange(0,99999)}catch(e){}var s=false;try{s=d.execCommand('copy')}catch(e){}d.body.removeChild(t);ok(s)}
function copy(x,el,pre){
 var n=x.split('|').join('\\n'),many=x.indexOf('|')>-1;
 function ok(s){if(s){if(el){el.classList.add('done');setTimeout(function(){el.classList.remove('done')},1300)}try{navigator.vibrate&&navigator.vibrate(12)}catch(e){}note(pre?pre+x:'✅ Copiado: '+(many?x.split('|').length+' comandos':x))}else note('⚠️ No se pudo copiar, mantén pulsado y copia manualmente')}
 if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(n).then(function(){ok(true)},function(){fb(n,ok)})}else fb(n,ok)
}
function run(c,el){
 var ok=false;
 try{if(typeof window.sendPrompt==='function'){window.sendPrompt(c);ok=true}}catch(e){}
 if(ok){if(el){el.classList.add('done');setTimeout(function(){el.classList.remove('done')},1500)}try{navigator.vibrate&&navigator.vibrate(14)}catch(e){}note('▶ Ejecutado: '+c);return}
 copy(c,el,'Copiado, pega y envía: ')
}
d.addEventListener('click',function(e){var t=e.target&&e.target.closest?e.target:null;if(!t)return;var r=t.closest('[data-run]');if(r){run(r.getAttribute('data-run'),r);return}var c=t.closest('[data-copy]');if(c)copy(c.getAttribute('data-copy'),c)});
var ut=d.getElementById('ut');
function two(n){return n<10?'0'+n:''+n}
if(ut){var us=parseInt(ut.getAttribute('data-s'),10)||0,u0=Date.now();
 var utk=function(){var x=Math.floor(us+(Date.now()-u0)/1000),a=[['ud',Math.floor(x/86400)],['uh',Math.floor(x%86400/3600)],['um',Math.floor(x%3600/60)],['us',x%60]];for(var i=0;i<4;i++){var el=d.getElementById(a[i][0]);if(el)el.textContent=two(a[i][1])}};
 utk();setInterval(utk,1000)}
var up=d.getElementById('up'),ck=d.getElementById('ck');
function fu(x){x=Math.floor(x);var D=Math.floor(x/86400),H=Math.floor(x%86400/3600),M=Math.floor(x%3600/60),S=x%60;return (D?D+'d ':'')+((H||D)?H+'h ':'')+M+'m '+S+'s'}
if(up){var s0=parseInt(up.getAttribute('data-s'),10)||0,t0=Date.now();setInterval(function(){up.textContent=fu(s0+(Date.now()-t0)/1000)},1000)}
if(ck){
 function tick(){try{ck.textContent=new Date().toLocaleTimeString('es-ES',{timeZone:'Asia/Jakarta',hour12:false,hour:'2-digit',minute:'2-digit',second:'2-digit'}).replace(/\\./g,':')}catch(e){var n=new Date();ck.textContent=two(n.getHours())+':'+two(n.getMinutes())+':'+two(n.getSeconds())}}
 tick();setInterval(tick,1000)
}
})();
`;

/**
 * Bangun kartu menu.
 * @param {object} o
 * @param {Array<{key,label,icon,desc,a,b,items:Array<{name,cmd,aliases,desc,usage,owner}>}>} o.cats
 * @param {string} o.openKey   kategori yang tampil duluan & terbuka
 * @param {{ping,pingLabel,pingClass,beat,uptime,uptimeSec,ram,ramNote,clock,extra}} o.status  panel Status Bot (EKG + metrik)
 * @param {boolean} o.js       sisipkan skrip salin / jam hidup (flag js)
 * @param {number} o.perPage   jumlah fitur per halaman di tiap kategori (bawaan 5)
 * @param {number} o.butterflies jumlah kupu-kupu terbang 0-6 (bawaan 6, 0 = mati)
 */
function buildCardHTML(o = {}) {
  const {
    title = 'MENÚ', subtitle = '', name = '', greeting = 'Hola', isOwner = false,
    chips = [], cats = [], openKey = '', footer = '', theme = null, status = null, perPage = 5, butterflies = 6,
    tip = '', js = false,
    avatar = '', roleLabel = '', compact = false, dev = null, themes = null, themeId = '', quick = [], promo = '', banner = '',
  } = o;

  const hex = /^#[0-9a-f]{6}$/i;
  const ordered = openKey ? [...cats.filter((c) => c.key === openKey), ...cats.filter((c) => c.key !== openKey)] : cats;
  const n = ordered.length;
  const initial = esc(String(name || (isOwner ? 'O' : 'U')).trim().charAt(0).toUpperCase() || 'U');

  // Aturan CSS: slide mana yang tampil menurut radio yang dicentang
  let stageCSS = '';
  for (let i = 1; i < n; i++) stageCSS += `#c${i}:checked~.stage .s0{display:none}#c${i}:checked~.stage .s${i}{display:block}`;
  const themeCSS = themeVars(theme);
  // Pemilih tema DI DALAM kartu (CSS murni: radio + label, jalan walau JavaScript diblokir).
  // Hanya berlaku untuk kartu ini; permanen lewat .menutema <nama>.
  const tl = Array.isArray(themes) ? themes.filter((t) => t && hex.test(t.a) && hex.test(t.b)) : [];
  let themeRadios = '', themeRowHTML = '', themeSwitchCSS = '';
  if (tl.length > 1) {
    const cur = Math.max(0, tl.findIndex((t) => t.id === themeId));
    themeRadios = tl.map((t, k) => `<input class="rd" type="radio" name="th" id="th${k}"${k === cur ? ' checked' : ''}>`).join('');
    themeRowHTML = `<div class="thm"><small>TEMA DE LA TARJETA</small>${tl.map((t, k) => `<label class="sw" for="th${k}" title="${esc(t.label || t.id)}" style="background:linear-gradient(135deg,${t.a},${t.b})"></label>`).join('')}</div>`;
    tl.forEach((t, k) => {
      const v = themeVars(t).replace(/^:root\{|\}$/g, '');
      themeSwitchCSS += `#th${k}:checked~.card{${v}}#th${k}:checked~.card label[for=th${k}]{border-color:#fff;box-shadow:0 0 0 2px ${t.a},0 0 12px ${t.b}}`;
      ordered.forEach((c, i) => {
        const d = Number(c.hue) || 0, sa = shiftHex(t.a, d), sb = shiftHex(t.b, d);
        themeSwitchCSS += `#th${k}:checked~.card .s${i}{--sa:${sa};--sb:${sb};--ra:${toRgb(sa)};--rb:${toRgb(sb)}}`;
      });
    });
  }

  const chipHTML = chips.length
    ? `<div class="chips">${chips.map((c) => `<div class="chip"><b>${esc(c.value)}</b><span>${esc(c.label)}</span></div>`).join('')}</div>` : '';

  const promoHTML = String(promo || '').trim() ? `<div class="pr">${String(promo).trim().split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => /^https?:\/\//i.test(l) ? `<span class="pu" data-copy="${esc(l)}">${esc(l)}</span>` : /^>/.test(l) ? `<p>${esc(l.replace(/^>\s*/, ''))}</p>` : `<b>${esc(l.replace(/^\*+|\*+$/g, ''))}</b>`).join('')}</div>` : '';
  const qkHTML = Array.isArray(quick) && quick.length
    ? `<div class="qk">${quick.map((q) => `<div class="qb" data-run="${esc(q.run)}">${ic(q.icon || 'play')}<span>${esc(q.label)}</span></div>`).join('')}</div>` : '';
  const st = status;
  const gauge = (pct, cls, val, unit, label, note) => {
    const p = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
    return `<div class="g ${esc(cls || 'g')}"><div class="gr"><svg viewBox="0 0 36 36" aria-hidden="true"><circle class="gt" cx="18" cy="18" r="15.5"/><circle class="gv" cx="18" cy="18" r="15.5" pathLength="100" stroke-dasharray="${p} 100" transform="rotate(-90 18 18)"/></svg><b>${esc(val)}<em>${esc(unit)}</em></b></div><small>${esc(label)}</small><span>${esc(note)}</span></div>`;
  };
  const up4 = (sec) => { const x = Math.max(0, Math.floor(Number(sec) || 0)); const t = (n) => String(n).padStart(2, '0'); return [t(Math.floor(x / 86400)), t(Math.floor((x % 86400) / 3600)), t(Math.floor((x % 3600) / 60)), t(x % 60)]; };
  const statusHTML = st ? (() => {
    const u = up4(st.uptimeSec);
    return `
    <div class="st" style="--bt:${esc(st.beat || '1.2s')}">
      <div class="sth">
        <div class="hr"><svg class="ht" viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="hg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--a)"/><stop offset="1" style="stop-color:var(--b)"/></linearGradient></defs><path fill="url(#hg)" d="M12 21s-7.2-4.7-9.4-9.2A5.4 5.4 0 0 1 12 6.4a5.4 5.4 0 0 1 9.4 5.4C19.2 16.3 12 21 12 21z"/></svg></div>
        <div class="stt"><b>ESTADO DEL BOT</b><span><i></i>EN LÍNEA • ${esc(st.pingLabel || 'Estable')}</span></div>
      </div>
      <div class="upn"><small>${ic('clock')}TIEMPO ACTIVO</small>
        <div class="ut" id="ut" data-s="${esc(st.uptimeSec)}">
          <div class="u1"><b id="ud">${u[0]}</b><small>DÍAS</small></div>
          <div class="u1"><b id="uh">${u[1]}</b><small>HORAS</small></div>
          <div class="u1"><b id="um">${u[2]}</b><small>MINUTOS</small></div>
          <div class="u1 sc"><b id="us">${u[3]}</b><small>SEGUNDOS</small></div>
        </div>
        ${st.since ? `<div class="since">Encendido desde ${esc(st.since)}</div>` : ''}
      </div>
      <div class="ecg"><svg viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true"><path class="e1" vector-effect="non-scaling-stroke" d="M0 32H30Q36 24 42 32H58L64 36L72 6L80 54L86 32H104Q118 18 132 32H230Q236 24 242 32H258L264 36L272 6L280 54L286 32H304Q318 18 332 32H400"/><path class="e2" vector-effect="non-scaling-stroke" d="M0 32H30Q36 24 42 32H58L64 36L72 6L80 54L86 32H104Q118 18 132 32H230Q236 24 242 32H258L264 36L272 6L280 54L286 32H304Q318 18 332 32H400"/></svg></div>
      <div class="gg">
        ${gauge(st.pingPct, st.pingClass, st.ping, 'ms', 'PING', st.pingLabel || 'Estable')}
        ${gauge(st.ramPct, st.ramClass, st.ram, 'MB', 'MEMORIA', st.ramNote || '')}
        ${gauge(st.cpuPct, st.cpuClass, st.cpuPct === undefined ? '-' : st.cpuPct, '%', 'CPU', st.cpuNote || 'carga')}
      </div>
      <div class="wk">${ic('clock')}<b id="ck">${esc(st.clock)}</b> hora local${st.extra ? ` • ${esc(st.extra)}` : ''}</div>
      ${st.info && st.info.length ? `<div class="inf">${st.info.map((x) => `<span>${esc(x)}</span>`).join('')}</div>` : ''}
    </div>`;
  })() : '';

  const radios = ordered.map((c, i) => `<input class="rd" type="radio" name="cat" id="c${i}"${i === 0 ? ' checked' : ''}>`).join('');

  const per = Math.max(1, Math.floor(Number(perPage)) || 5);
  let pageCSS = '';
  const kindTag = (k) => (k === 'text' ? 'TEXTO' : k === 'media' ? 'MEDIA' : k === 'any' ? 'TEXTO/MEDIA' : '');
  const row = (it) => `
        <div class="it" ${it.run ? `data-run="${esc(it.run)}"` : `data-copy="${esc(it.cmd)}"`}><div class="pl">${ic('play')}</div><div class="tx"><div class="n">${esc(it.name)}${kindTag(it.kind) ? `<span class="tg i">${kindTag(it.kind)}</span>` : ''}${it.owner ? '<span class="tg">OWNER</span>' : ''}${it.group ? '<span class="tg g">GRUPO</span>' : ''}</div>${compact ? '' : `<div class="d">${esc(it.desc || 'Sin descripción.')}</div>${it.usage ? `<div class="u">${esc(it.usage)}</div>` : ''}`}</div><div class="cm">${esc(it.cmd)}</div></div>`;

  const slides = ordered.map((c, i) => {
    const prev = (i - 1 + n) % n, next = (i + 1) % n;
    const total = c.items.length;
    const realTotal = c.count || total; // c.count = jumlah asli kategori (daftar bisa dipotong supaya kartu ringan)
    const pages = [];
    for (let k = 0; k < total; k += per) pages.push(c.items.slice(k, k + per));
    const P = pages.length;

    for (let k = 1; k < P; k++) pageCSS += `#p${i}_${k}:checked~.pgs .pg0{display:none}#p${i}_${k}:checked~.pgs .pg${k}{display:block}`;
    const pageRadios = P > 1 ? pages.map((_, k) => `<input class="rd" type="radio" name="pg${i}" id="p${i}_${k}"${k === 0 ? ' checked' : ''}>`).join('') : '';
    const pagesHTML = pages.map((list, k) => {
      const pPrev = (k - 1 + P) % P, pNext = (k + 1) % P;
      const from = k * per + 1, to = Math.min(total, (k + 1) * per);
      const pager = P > 1
        ? `<div class="pgr"><label class="pgb" for="p${i}_${pPrev}">‹ Anterior</label><div class="pgi"><b>${k + 1}/${P}</b><small>funciones ${from}–${to} de ${realTotal}</small></div><label class="pgb" for="p${i}_${pNext}">Siguiente ›</label></div>`
        : '';
      return `<div class="pg pg${k}">${list.map(row).join('')}${pager}</div>`;
    }).join('');

    const dots = ordered.map((_, k) => `<label class="dt${k === i ? ' on' : ''}" for="c${k}"></label>`).join('');
    const peek = c.items.filter((it) => !it.more).slice(0, 3).map((it) => `<span>${esc(it.cmd)}</span>`).join('');
    const all = c.items.filter((it) => !it.more).map((it) => it.cmd).join('|');
    return `
    <div class="sl s${i}"${tl.length > 1 ? '' : ` style="--sa:${c.a};--sb:${c.b};--ra:${toRgb(c.a)};--rb:${toRgb(c.b)}"`}>
      <div class="nav"><label class="nb" for="c${prev}">‹</label><div class="dots">${dots}</div><label class="nb" for="c${next}">›</label></div>
      <div class="si">
        <div class="ic"><div class="ib">${ic(c.iconKey || c.key)}</div></div>
        <div class="nm">${esc(c.label)}</div>
        <div class="ds">${esc(c.desc)}</div>
        <div class="pk">${peek}</div>
        <details open>
          <summary>${realTotal} funciones • toca para ejecutar</summary>
          <div class="fl">
            ${pageRadios}
            <div class="ca jsonly" data-copy="${esc(all)}">${ic('copy')}Copiar todos los comandos</div>
            <div class="pgs">${pagesHTML}</div>
          </div>
        </details>
      </div>
    </div>`;
  }).join('');

  const titleHTML = [...String(title)].map((ch, i) => `<span style="--i:${i}">${ch === ' ' ? '&nbsp;' : esc(ch)}</span>`).join('');
  const headHTML = `<div class="top"><div class="title" aria-label="${esc(title)}">${titleHTML}</div><div class="sub">${esc(subtitle)}</div></div><div class="line"></div>`;
  const defTip = js
    ? 'Toca una función para ejecutarla al instante • las funciones marcadas TEXTO/MEDIA pedirán el contenido primero'
    : 'Toca una función para abrir la lista • mantén pulsado un comando para copiarlo';

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="color-scheme" content="dark">
<title>${esc(title)}</title>
<style>${CSS}${stageCSS}${pageCSS}${themeCSS}${themeSwitchCSS}${banner ? `.bnr{position:relative;z-index:1;margin:-18px -16px 0;aspect-ratio:16/9;overflow:hidden}.bnr img{display:block;width:100%;height:100%;object-fit:cover}.bnr:after{content:'';position:absolute;inset:0;background:linear-gradient(180deg,transparent 45%,var(--c1));box-shadow:inset 0 0 40px rgba(var(--rb),.35)}.bnr span{position:absolute;z-index:1;top:12px;left:12px;padding:4px 10px;border-radius:20px;font-size:10px;font-weight:700;letter-spacing:2px;color:#fff;background:rgba(0,0,0,.45);border:1px solid rgba(var(--ra),.8)}.bnr~.top{position:relative;z-index:2;margin-top:-30px;text-shadow:0 2px 10px #000}.card .hello,.card .qk .qb,.card .st{border:1px solid rgba(var(--ra),.35);box-shadow:0 6px 18px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.07)}.card .hello{border-radius:18px}` : ''}</style>
</head>
<body>
<div class="wrap">${themeRadios}<div class="card">
  <div class="glow g1"></div><div class="glow g2"></div>
  ${banner ? `<div class="bnr"><img src="${banner}" alt=""><span>✦ EDICIÓN ANIME</span></div>` : ''}
  ${headHTML}
  <div class="hello">
    <div class="av">${avatar ? `<img src="${esc(avatar)}" alt="">` : initial}</div>
    <div class="who"><small>${esc(greeting)},</small><b>${esc(name || (isOwner ? 'Owner' : 'Usuario'))}</b><span class="role${isOwner ? ' o' : ''}">${ic(isOwner || /premium/i.test(roleLabel) ? 'crown' : 'globe')}${esc(roleLabel || (isOwner ? 'Owner • Acceso total' : 'Usuario público'))}</span></div>
    <div class="on"><i></i>EN LÍNEA</div>
  </div>
  ${chipHTML}
  ${qkHTML}
  ${themeRowHTML}
  ${statusHTML}
  ${radios}
  <div class="stage">${slides}
  </div>
  ${cats.length ? `<p class="tip">${esc(tip || defTip)}</p>` : ''}
  ${dev ? `<div class="dev" data-copy="${esc(dev.url)}"><b>${esc(dev.text)}</b><span>${esc(dev.url)}</span></div>` : ''}
  ${promoHTML}
  <div class="foot">${esc(footer)}</div>
  ${butterflyHTML(butterflies)}
</div></div>
<div class="toast" id="toast" role="status"></div>
${js ? `<script>${JS}</script>` : ''}
</body>
</html>`;
}

const _exports = { buildCardHTML, themeVars, mixHex, shiftHex, esc };

export default _exports
export { _exports as 'module.exports' }
