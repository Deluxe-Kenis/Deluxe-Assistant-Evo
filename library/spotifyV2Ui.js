/*
-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-_-
 * © : 𝘾𝙍𝙀𝘼𝙏𝙊𝙍 : @rnzdzy_
 * © : 𝙒𝙃𝘼𝙏𝙎𝘼𝙋𝙋 : wa.me/6283165835004
 * © : 𝘾𝙃𝘼𝙉𝙉𝙀𝙇 : https://whatsapp.com/channel/0029Vb91zWW2UPBL81ZqwJ39
-_-_-_-_-_-( Jangan hapus Credit )_-_-_-_-_-_-_-
*/



function escHtml(s) {
    return String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function safeJson(obj) {
    return JSON.stringify(obj)
        .replace(/</g, '\\u003c')
        .replace(/>/g, '\\u003e')
        .replace(/&/g, '\\u0026')
        .replace(/\u2028|\u2029/g, '');
}

const LUXURY_IOS_3D_CSS = `
:root{
  --rgb:214,174,148;
  --acc:rgb(var(--rgb));
  --ink:#ffffff;
  --soft:rgba(255,255,255,.72);
  --muted:rgba(255,255,255,.46);
  --sys:-apple-system,BlinkMacSystemFont,"SF Pro Display","SF Pro Text","Helvetica Neue",Arial,sans-serif;
}
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}
html,body{background:transparent;color:var(--ink);font-family:var(--sys);width:100%;overflow-x:hidden;-webkit-font-smoothing:antialiased}
button,input{font-family:inherit;color:inherit}
svg{display:block;flex-shrink:0}

.scene{
  width:100%;max-width:402px;margin:0 auto;padding:8px 6px;
  perspective:1100px;
}
.card-3d{
  position:relative;transform-style:preserve-3d;
  transition:transform .24s cubic-bezier(.22,1,.36,1);
}

.ios-card{
  position:relative;border-radius:36px;overflow:hidden;transform-style:preserve-3d;
  background:
    radial-gradient(115% 68% at 24% 0%,rgba(var(--rgb),.44),rgba(var(--rgb),.12) 48%,transparent 78%),
    radial-gradient(96% 58% at 88% 100%,rgba(var(--rgb),.24),transparent 68%),
    linear-gradient(168deg,#262028 0%,#17151c 50%,#0f0f15 100%);
  border:1.5px solid rgba(255,255,255,.36);
  box-shadow:
    0 22px 48px rgba(0,0,0,.74),
    0 8px 20px rgba(0,0,0,.46),
    0 1.5px 1px rgba(255,255,255,.44) inset,
    0 -1.5px 1px rgba(255,255,255,.14) inset;
  padding:14px 18px 16px;
  transition:border-color .35s ease,box-shadow .35s ease;
}
.ios-card.is-playing{
  border-color:rgba(255,255,255,.48);
  box-shadow:
    0 26px 56px rgba(0,0,0,.78),
    0 0 36px rgba(var(--rgb),.28),
    0 1.5px 1px rgba(255,255,255,.52) inset,
    0 -1.5px 1px rgba(255,255,255,.18) inset;
}

/* LIGHTWEIGHT AMBIENT BLURRED COVER GLASS LAYER (SINGLE PASS FOR ANDROID/WA BUSINESS) */
.amb-bg{
  position:absolute;inset:-18px;z-index:0;pointer-events:none;
  background-size:cover;background-position:center;
  filter:blur(22px) saturate(1.45) brightness(.72);
  transform:translateZ(0) scale(1.12);opacity:.82;
  transition:opacity .45s ease,background-image .4s ease;
}
.amb-scrim{
  position:absolute;inset:0;z-index:0;pointer-events:none;
  background:
    radial-gradient(110% 65% at 50% 18%,rgba(255,255,255,.08),transparent 58%),
    linear-gradient(180deg,rgba(18,16,24,.24) 0%,rgba(14,13,20,.56) 54%,rgba(10,10,16,.80) 100%);
}
.glint{
  position:absolute;inset:0;z-index:1;pointer-events:none;border-radius:36px;
  background:radial-gradient(circle at var(--gx,50%) var(--gy,20%),rgba(255,255,255,.15),rgba(255,255,255,.02) 34%,transparent 62%);
  opacity:.65;transition:opacity .25s ease;
}
.inner{position:relative;z-index:2;transform-style:preserve-3d}

/* TOP IOS GRABBER & MICRO PILLS */
.top-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px}
.grabber{
  width:36px;height:4px;border-radius:999px;background:rgba(255,255,255,.32);
  box-shadow:0 1px 2px rgba(0,0,0,.25);flex:none;
}
.pill-sm{
  display:inline-flex;align-items:center;gap:5px;height:24px;padding:0 9px;border-radius:999px;
  border:1px solid rgba(255,255,255,.20);background:rgba(255,255,255,.12);
  box-shadow:0 1px 0 rgba(255,255,255,.18) inset;
  font-size:9.5px;font-weight:700;letter-spacing:.4px;color:rgba(255,255,255,.90);
  cursor:pointer;transition:transform .14s,background .2s,border-color .2s;
}
.pill-sm:active{transform:scale(.93)}
.pill-sm .dot{width:5.5px;height:5.5px;border-radius:50%;background:rgba(255,255,255,.55)}
.pill-sm.live{background:rgba(52,211,153,.20);border-color:rgba(52,211,153,.48);color:#d1fae5}
.pill-sm.live .dot{background:#34d399;box-shadow:0 0 6px #34d399}
.pill-sm.ready{background:rgba(255,255,255,.12);border-color:rgba(255,255,255,.24);color:#f8fafc}
.pill-sm.ready .dot{background:#60a5fa;box-shadow:0 0 6px #60a5fa}
.pill-sm.saved{background:rgba(255,255,255,.22);border-color:rgba(255,255,255,.45);color:#fff}
.pill-sm svg{width:11px;height:11px}

.view{display:none}
.view.on{display:block;animation:iosFade .20s cubic-bezier(.22,1,.36,1)}
@keyframes iosFade{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}

/* 3D ARTWORK STAGE (DETERMINISTIC PIXEL HEIGHT — ZERO ASPECT-RATIO SHUDDER ON WA) */
.art-stage{
  position:relative;width:248px;height:248px;margin:2px auto 14px;
  perspective:900px;transform-style:preserve-3d;
}
@media (max-width:340px){
  .art-stage{width:212px;height:212px}
}
.art-shadow{
  position:absolute;inset:12px 14px -8px;border-radius:26px;
  background:radial-gradient(ellipse at center,rgba(var(--rgb),.52) 0%,rgba(0,0,0,.62) 55%,transparent 76%);
  opacity:.74;transform:translateZ(-18px);
  transition:opacity .4s,transform .4s;
}
.ios-card.is-playing .art-shadow{opacity:.95;transform:translateZ(-24px) scale(1.04)}
.art-card{
  position:relative;width:100%;height:100%;border-radius:20px;overflow:hidden;cursor:pointer;
  background:linear-gradient(145deg,rgba(255,255,255,.14),rgba(0,0,0,.35));
  border:1px solid rgba(255,255,255,.24);
  box-shadow:0 16px 34px rgba(0,0,0,.52),0 1px 0 rgba(255,255,255,.32) inset;
  transform:translateZ(16px) scale(.95);
  transition:transform .42s cubic-bezier(.22,1,.36,1),box-shadow .38s ease;
  display:flex;align-items:center;justify-content:center;
}
.ios-card.is-playing .art-card{
  transform:translateZ(28px) scale(1);
  box-shadow:0 22px 46px rgba(0,0,0,.62),0 8px 22px rgba(var(--rgb),.28),0 1px 0 rgba(255,255,255,.36) inset;
}
.art-card:active{transform:translateZ(18px) scale(.93)!important}
.art-card img{width:100%;height:100%;object-fit:cover;display:block}
.art-card .ph{width:56px;height:56px;fill:rgba(255,255,255,.45)}
.art-gloss{
  position:absolute;inset:0;pointer-events:none;
  background:linear-gradient(135deg,rgba(255,255,255,.20) 0%,rgba(255,255,255,.03) 28%,transparent 52%,rgba(0,0,0,.15) 100%);
}
.art-glyph{
  position:absolute;left:50%;top:50%;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;
  background:rgba(16,16,24,.78);
  border:1px solid rgba(255,255,255,.28);display:flex;align-items:center;justify-content:center;
  opacity:0;pointer-events:none;transform:scale(.72);transition:opacity .2s,transform .22s;
}
.art-glyph.pop{opacity:1;transform:scale(1)}
.art-glyph svg{width:26px;height:26px;fill:#fff}

/* TITLE + ARTIST + 6-BAR IOS EQUALIZER (MATCHING VIDEO) */
.np-row{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:8px;padding:0 2px}
.np-meta{min-width:0;flex:1}
.mq{
  overflow:hidden;white-space:nowrap;
  -webkit-mask-image:linear-gradient(90deg,#000 0%,#000 92%,transparent 100%);
  mask-image:linear-gradient(90deg,#000 0%,#000 92%,transparent 100%);
}
.mq.go{
  -webkit-mask-image:linear-gradient(90deg,transparent,#000 5%,#000 94%,transparent);
  mask-image:linear-gradient(90deg,transparent,#000 5%,#000 94%,transparent);
}
.mi{display:inline-block;white-space:nowrap}
.mi span{display:inline-block;font-size:18px;font-weight:700;letter-spacing:-.25px;color:#fff;line-height:1.25;padding-right:42px}
.mi span+span{display:none}
.mq.go .mi span+span{display:inline-block}
.mq.go .mi{animation:marquee var(--md,11s) linear infinite}
@keyframes marquee{from{transform:translateX(0)}to{transform:translateX(-50%)}}
.np-artist{font-size:13.5px;font-weight:500;color:var(--soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}

.ios-eq{
  display:flex;align-items:center;justify-content:center;gap:3px;height:26px;padding:4px 6px;
  border-radius:10px;cursor:pointer;flex:none;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.10);
}
.ios-eq:active{transform:scale(.92)}
.ios-eq i{
  display:block;width:2.8px;height:16px;border-radius:99px;background:rgba(255,255,255,.92);
  transform-origin:center;transform:scaleY(.35);transition:transform .08s linear;
}

/* LIVE LYRIC PEEK PILL */
.lyr-peek{
  display:flex;align-items:center;justify-content:space-between;gap:8px;
  padding:7px 11px;border-radius:14px;margin-bottom:10px;cursor:pointer;
  background:rgba(255,255,255,.10);border:1px solid rgba(255,255,255,.16);
  transition:background .18s,transform .14s;
}
.lyr-peek:active{transform:scale(.98);background:rgba(255,255,255,.14)}
.lyr-peek-txt{
  flex:1;min-width:0;font-size:11.5px;font-weight:600;color:rgba(255,255,255,.92);
  white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
}
.lyr-peek-tag{
  flex:none;font-size:8.5px;font-weight:800;letter-spacing:.75px;text-transform:uppercase;
  color:rgba(255,255,255,.72);padding:2px 6px;border-radius:999px;background:rgba(255,255,255,.10);
}

.dl-bar{display:none;height:3px;border-radius:999px;background:rgba(255,255,255,.16);overflow:hidden;margin-bottom:8px}
.dl-bar.show{display:block}
.dl-fill{height:100%;width:0%;background:#fff;border-radius:999px;transition:width .18s ease}

/* IOS PROGRESS SCRUBBER */
.seek-wrap{margin-bottom:12px}
input[type=range].ios-seek{
  width:100%;height:5px;border-radius:999px;outline:none;cursor:pointer;-webkit-appearance:none;appearance:none;
  background:linear-gradient(90deg,#ffffff var(--pct,0%),rgba(255,255,255,.25) var(--pct,0%));
  transition:height .15s ease;
}
input[type=range].ios-seek:active{height:7px}
input[type=range].ios-seek::-webkit-slider-thumb{
  -webkit-appearance:none;width:12px;height:12px;border-radius:50%;background:#fff;
  box-shadow:0 1px 6px rgba(0,0,0,.45);transition:transform .14s ease;
}
input[type=range].ios-seek:active::-webkit-slider-thumb{transform:scale(1.3)}
.times{
  display:flex;justify-content:space-between;align-items:center;
  font-size:11px;font-weight:600;color:rgba(255,255,255,.64);margin-top:6px;font-variant-numeric:tabular-nums;
}
.times #t-rem{cursor:pointer}

/* IOS TRANSPORT CONTROLS (<<  ||  >>) */
.ctrls{
  display:flex;align-items:center;justify-content:center;gap:34px;margin:6px 0 16px;
}
.ibtn{
  width:48px;height:48px;border:0;border-radius:50%;background:transparent;color:#fff;
  display:flex;align-items:center;justify-content:center;cursor:pointer;
  transition:transform .14s cubic-bezier(.22,1,.36,1),background .18s;
}
.ibtn:active{transform:scale(.84);background:rgba(255,255,255,.12)}
.ibtn svg{width:32px;height:32px;fill:currentColor}
.pp-btn{
  width:62px;height:62px;border:0;border-radius:50%;background:transparent;color:#fff;
  display:flex;align-items:center;justify-content:center;cursor:pointer;
  transition:transform .15s cubic-bezier(.22,1,.36,1),background .18s;
}
.pp-btn:active{transform:scale(.84);background:rgba(255,255,255,.14)}
.pp-btn svg{width:40px;height:40px;fill:#fff;filter:drop-shadow(0 4px 12px rgba(0,0,0,.3))}

/* IOS VOLUME SLIDER */
.vol-row{display:flex;align-items:center;gap:10px;margin-bottom:16px;padding:0 2px}
.vol-ic{
  width:22px;height:22px;border:0;background:transparent;color:rgba(255,255,255,.68);
  display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;
}
.vol-ic svg{width:16px;height:16px;fill:currentColor}
input[type=range].ios-vol{
  flex:1;height:5px;border-radius:999px;outline:none;cursor:pointer;-webkit-appearance:none;appearance:none;
  background:linear-gradient(90deg,#ffffff var(--vp,92%),rgba(255,255,255,.24) var(--vp,92%));
}
input[type=range].ios-vol::-webkit-slider-thumb{
  -webkit-appearance:none;width:11px;height:11px;border-radius:50%;background:#fff;
  box-shadow:0 1px 4px rgba(0,0,0,.45);
}

/* BOTTOM IOS DOCK (LYRICS - AIRPLAY IPHONE PILL - PLAYLIST) */
.ios-dock{
  display:flex;align-items:center;justify-content:space-between;gap:10px;
  padding-top:2px;
}
.dock-ic{
  position:relative;width:36px;height:34px;border:0;border-radius:12px;
  background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);color:rgba(255,255,255,.78);
  display:flex;align-items:center;justify-content:center;cursor:pointer;
  transition:transform .14s,background .18s,color .18s,border-color .18s;
}
.dock-ic:active{transform:scale(.9)}
.dock-ic.on{background:rgba(255,255,255,.24);border-color:rgba(255,255,255,.46);color:#fff;box-shadow:0 4px 14px rgba(0,0,0,.25)}
.dock-ic svg{width:17px;height:17px}
.dock-badge{
  position:absolute;top:-5px;right:-5px;min-width:16px;height:16px;padding:0 4px;border-radius:999px;
  background:#fff;color:#111;font-size:9px;font-weight:800;display:none;align-items:center;justify-content:center;
  box-shadow:0 2px 6px rgba(0,0,0,.4);
}
.dock-badge.show{display:flex}

.airplay-pill{
  display:inline-flex;align-items:center;justify-content:center;gap:6px;
  height:32px;padding:0 15px;border-radius:999px;cursor:pointer;
  background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.24);
  font-size:11.5px;font-weight:700;letter-spacing:.15px;color:#fff;
  box-shadow:0 4px 12px rgba(0,0,0,.22),0 1px 0 rgba(255,255,255,.16) inset;
  transition:transform .14s,background .18s;
}
.airplay-pill:active{transform:scale(.94)}
.airplay-pill.on{background:rgba(255,255,255,.26);border-color:rgba(255,255,255,.5)}
.airplay-pill svg{width:15px;height:15px}

/* IOS CONTROL CENTER FX SHEET */
.fx-sheet{
  position:absolute;left:12px;right:12px;bottom:60px;z-index:20;
  border-radius:26px;padding:14px 14px 13px;
  background:rgba(20,20,28,.95);
  border:1px solid rgba(255,255,255,.24);
  box-shadow:0 20px 44px rgba(0,0,0,.78),0 1px 0 rgba(255,255,255,.22) inset;
  display:none;transform-origin:bottom center;
}
.fx-sheet.show{display:block;animation:sheetPop .2s cubic-bezier(.22,1,.36,1)}
@keyframes sheetPop{from{opacity:0;transform:translateY(10px) scale(.96)}to{opacity:1;transform:none}}
.fx-hdr{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}
.fx-title{font-size:11px;font-weight:800;letter-spacing:.9px;text-transform:uppercase;color:rgba(255,255,255,.86)}
.fx-close{
  width:24px;height:24px;border:0;border-radius:50%;background:rgba(255,255,255,.12);color:#fff;
  display:flex;align-items:center;justify-content:center;cursor:pointer;font-size:13px;font-weight:700;
}
.fx-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-bottom:9px}
.fx-btn{
  height:34px;border-radius:12px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.07);
  color:rgba(255,255,255,.84);font-size:10.5px;font-weight:700;cursor:pointer;
  transition:all .16s ease;
}
.fx-btn.on{background:#fff;color:#111;border-color:#fff;box-shadow:0 4px 14px rgba(255,255,255,.25)}
.fx-row2{display:flex;align-items:center;justify-content:space-between;gap:7px}
.fx-sub{font-size:10px;color:rgba(255,255,255,.6);font-weight:600}
.upg-btn{
  display:none;height:26px;padding:0 10px;border-radius:999px;border:1px solid rgba(52,211,153,.5);
  background:rgba(52,211,153,.18);color:#d1fae5;font-size:9.5px;font-weight:800;cursor:pointer;
}
.upg-btn.show{display:inline-flex;align-items:center;gap:4px}

/* ADVANCED APPLE MUSIC 3D LYRICS VIEW */
.lyr-hdr{
  display:flex;align-items:center;gap:10px;padding-bottom:10px;margin-bottom:6px;
  border-bottom:1px solid rgba(255,255,255,.12);
}
.lyr-mini-art{
  width:42px;height:42px;border-radius:10px;overflow:hidden;flex:none;
  background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.22);
  display:flex;align-items:center;justify-content:center;
  box-shadow:0 6px 16px rgba(0,0,0,.45);
}
.lyr-mini-art img{width:100%;height:100%;object-fit:cover;display:block}
.lyr-mini-art svg{width:18px;height:18px;fill:rgba(255,255,255,.4)}
.lyr-meta{min-width:0;flex:1}
.lyr-t{font-size:14px;font-weight:800;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lyr-a{font-size:11px;color:var(--soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}
.lyr-ctl{
  width:32px;height:32px;border-radius:50%;border:1px solid rgba(255,255,255,.18);
  background:rgba(255,255,255,.12);color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;flex:none;
}
.lyr-ctl svg{width:14px;height:14px;fill:currentColor}
.lyr-badge{
  flex:none;font-size:8.5px;font-weight:800;letter-spacing:.7px;padding:3px 7px;border-radius:999px;
  background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.22);color:#fff;text-transform:uppercase;
}

.lyr-stage{position:relative;margin-bottom:8px}
.lyr-box{
  position:relative;height:348px;overflow-y:auto;padding:84px 4px 120px;
  scroll-behavior:smooth;scrollbar-width:none;font-size:17px;
  -webkit-mask-image:linear-gradient(180deg,transparent 0%,#000 13%,#000 84%,transparent 100%);
  mask-image:linear-gradient(180deg,transparent 0%,#000 13%,#000 84%,transparent 100%);
}
.lyr-box::-webkit-scrollbar{display:none}
.lyr-box.sz-sm{font-size:14.5px}
.lyr-box.sz-lg{font-size:20px}

.lline{
  font-size:1em;line-height:1.42;font-weight:700;color:rgba(255,255,255,.32);
  padding:8px 8px;border-radius:14px;cursor:pointer;text-align:left;word-break:break-word;
  transform-origin:left center;
  transition:opacity .24s ease,transform .28s cubic-bezier(.22,1,.36,1),background .22s ease;
}
.lline.stanza{margin-top:16px}
.lline.d1{opacity:.76;color:rgba(255,255,255,.88);transform:scale(.985) translateZ(0)}
.lline.d2{opacity:.44;color:rgba(255,255,255,.76);transform:scale(.965) translateZ(0)}
.lline.past{opacity:.38;color:rgba(255,255,255,.72);transform:scale(.968) translateZ(0)}
.lyr-box.browsing .lline{opacity:.78!important;transform:none!important}
.lyr-box.browsing .lline.act{opacity:1!important}
.lline.act{
  opacity:1!important;transform:scale(1.03) translateZ(8px)!important;
  color:rgba(255,255,255,.50);
  background:linear-gradient(90deg,rgba(255,255,255,.12),rgba(255,255,255,.02));
  box-shadow:0 6px 18px rgba(0,0,0,.20);
}
.lline .lw{
  display:inline;transition:color .16s ease,text-shadow .16s ease;
}
.lline.act .lw.lit{
  color:#ffffff;
  text-shadow:0 0 18px rgba(255,255,255,.48),0 2px 14px rgba(var(--rgb),.55);
}

.lline.interlude{display:flex;align-items:center;gap:7px;padding:12px 10px;cursor:default}
.lline.interlude i{width:7px;height:7px;border-radius:50%;background:rgba(255,255,255,.32);display:block}
.lline.interlude.act{background:transparent;box-shadow:none}
.lline.interlude.act i{background:#fff;box-shadow:0 0 10px rgba(255,255,255,.6);animation:idot 1.2s ease-in-out infinite}
.lline.interlude.act i:nth-child(2){animation-delay:.22s}
.lline.interlude.act i:nth-child(3){animation-delay:.44s}
@keyframes idot{0%,100%{transform:scale(.75);opacity:.45}50%{transform:scale(1.35);opacity:1}}

.stanza-blk{
  padding:12px 13px;border-radius:16px;margin-bottom:10px;
  background:rgba(255,255,255,.075);border:1px solid rgba(255,255,255,.12);
}
.stanza-lbl{
  font-size:9px;font-weight:800;letter-spacing:1.1px;color:rgba(255,255,255,.85);text-transform:uppercase;
  margin-bottom:6px;padding-bottom:4px;border-bottom:1px solid rgba(255,255,255,.1);
}
.stanza-ln{font-size:.88em;line-height:1.58;font-weight:600;color:rgba(255,255,255,.92);padding:2px 0;text-align:left;word-break:break-word}

.lyr-follow{
  position:absolute;left:50%;bottom:14px;transform:translateX(-50%);z-index:6;
  display:none;align-items:center;gap:6px;height:30px;padding:0 13px;border-radius:999px;
  border:1px solid rgba(255,255,255,.35);background:rgba(18,18,24,.94);
  color:#fff;font-size:10.5px;font-weight:700;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.5);
}
.lyr-follow.show{display:inline-flex}
.lyr-follow i{width:6px;height:6px;border-radius:50%;background:#fff;display:block}

.lyr-bar{
  display:flex;align-items:center;justify-content:space-between;gap:6px;
  padding:8px 0 10px;border-top:1px solid rgba(255,255,255,.1);margin-bottom:4px;
}
.sbtn2{
  height:27px;padding:0 9px;border-radius:999px;border:1px solid rgba(255,255,255,.16);
  background:rgba(255,255,255,.09);color:#fff;font-size:10px;font-weight:700;cursor:pointer;
  display:inline-flex;align-items:center;gap:4px;
}
.sbtn2:active{transform:scale(.94);background:rgba(255,255,255,.22)}
.sbtn2 svg{width:12px;height:12px}

/* PLAYLIST VIEW (NO SEARCH BAR!) */
.pl-hdr{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
.pl-title{font-size:16px;font-weight:800;color:#fff;letter-spacing:-.2px}
.pl-sub{font-size:10.5px;color:var(--soft);margin-top:2px}
.pl-acts{display:flex;align-items:center;gap:6px}
.shuf-btn{
  height:28px;padding:0 11px;border-radius:999px;border:1px solid rgba(255,255,255,.2);
  background:rgba(255,255,255,.12);color:#fff;font-size:10.5px;font-weight:700;cursor:pointer;
  display:inline-flex;align-items:center;gap:5px;
}
.shuf-btn:active{transform:scale(.94)}
.shuf-btn svg{width:12px;height:12px}

.toast{
  display:none;margin-bottom:8px;padding:8px 12px;border-radius:14px;
  background:rgba(255,255,255,.15);border:1px solid rgba(255,255,255,.28);
  color:#fff;font-size:11px;font-weight:700;text-align:center;
}
.toast.show{display:block;animation:iosFade .18s ease}

.pl-list{
  display:flex;flex-direction:column;gap:7px;height:336px;overflow-y:auto;
  padding:2px 1px;scroll-behavior:smooth;scrollbar-width:none;margin-bottom:10px;
}
.pl-list::-webkit-scrollbar{display:none}
.trk{
  display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:16px;
  background:rgba(255,255,255,.075);border:1px solid rgba(255,255,255,.12);
  cursor:pointer;transition:transform .14s ease,background .18s,border-color .18s;
}
.trk:active{transform:scale(.98)}
.trk.now{
  background:rgba(255,255,255,.18);border-color:rgba(255,255,255,.42);
  box-shadow:0 8px 20px rgba(0,0,0,.28);
}
.trk-num{width:18px;text-align:center;font-size:11px;font-weight:700;color:var(--muted);font-variant-numeric:tabular-nums;flex:none}
.trk.now .trk-num{color:#fff}
.trk-art{
  position:relative;width:44px;height:44px;border-radius:11px;flex:none;overflow:hidden;
  background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.18);
  display:flex;align-items:center;justify-content:center;
}
.trk-art img{width:100%;height:100%;object-fit:cover;display:block}
.trk-art .ph{width:18px;height:18px;fill:rgba(255,255,255,.4)}
.trk-eq{position:absolute;inset:0;background:rgba(0,0,0,.55);display:none;align-items:center;justify-content:center;gap:2.5px}
.trk.now .trk-eq{display:flex}
.trk-eq i{width:2.5px;height:14px;border-radius:2px;background:#fff;transform:scaleY(.35)}
.ios-card.is-playing .trk.now .trk-eq i{animation:eq .72s ease-in-out infinite alternate}
.ios-card.is-playing .trk.now .trk-eq i:nth-child(2){animation-delay:.18s}
.ios-card.is-playing .trk.now .trk-eq i:nth-child(3){animation-delay:.34s}
@keyframes eq{from{transform:scaleY(.25)}to{transform:scaleY(1)}}

.trk-meta{min-width:0;flex:1}
.trk-top{display:flex;align-items:center;gap:5px}
.trk-t{font-size:12.5px;font-weight:700;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;min-width:0}
.badge-ready{
  flex:none;font-size:7.6px;font-weight:800;letter-spacing:.6px;padding:2px 6px;border-radius:999px;
  background:rgba(52,211,153,.22);border:1px solid rgba(52,211,153,.48);color:#d1fae5;text-transform:uppercase;
}
.badge-saved{
  flex:none;font-size:7.6px;font-weight:800;letter-spacing:.6px;padding:2px 6px;border-radius:999px;
  background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.26);color:#fff;text-transform:uppercase;
}
.trk-a{font-size:10.5px;color:var(--soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px;font-variant-numeric:tabular-nums}
.tbtn{
  width:29px;height:29px;border-radius:10px;border:1px solid rgba(255,255,255,.14);
  background:rgba(255,255,255,.08);color:#fff;display:flex;align-items:center;justify-content:center;
  cursor:pointer;flex:none;
}
.tbtn:active{transform:scale(.9);background:rgba(255,255,255,.22)}
.tbtn svg{width:13px;height:13px}

.empty-pl{
  display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;
  height:320px;padding:20px 14px;border-radius:22px;
  background:rgba(255,255,255,.06);border:1px dashed rgba(255,255,255,.2);
}
.empty-ic{
  width:54px;height:54px;border-radius:18px;background:rgba(255,255,255,.12);
  border:1px solid rgba(255,255,255,.22);display:flex;align-items:center;justify-content:center;margin-bottom:12px;
}
.empty-ic svg{width:26px;height:26px;fill:#fff}
.empty-pl h4{font-size:14.5px;font-weight:800;color:#fff;margin-bottom:6px}
.empty-pl p{font-size:11.5px;color:var(--soft);line-height:1.55;margin-bottom:12px}
.cmd-box{
  width:100%;text-align:left;padding:10px 12px;border-radius:14px;
  background:rgba(0,0,0,.28);border:1px solid rgba(255,255,255,.14);font-size:11px;line-height:1.7;color:rgba(255,255,255,.9);
}
.cmd-box b{color:#fff}

/* FLOATING MINI PLAYER BAR IN PLAYLIST VIEW */
.mbar{
  display:none;align-items:center;gap:10px;margin-bottom:10px;padding:8px 10px;border-radius:18px;
  background:rgba(255,255,255,.15);border:1px solid rgba(255,255,255,.26);cursor:pointer;
  box-shadow:0 1px 0 rgba(255,255,255,.18) inset;
}
.mbar.show{display:flex}
.mart{width:38px;height:38px;border-radius:10px;overflow:hidden;background:rgba(255,255,255,.1);flex:none;border:1px solid rgba(255,255,255,.2);display:flex;align-items:center;justify-content:center}
.mart img{width:100%;height:100%;object-fit:cover;display:block}
.mmeta{min-width:0;flex:1}
.mt{font-size:12px;font-weight:800;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ma{font-size:10px;color:var(--soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}
.mpp{
  width:34px;height:34px;border:0;border-radius:50%;background:#fff;color:#111;
  display:flex;align-items:center;justify-content:center;cursor:pointer;flex:none;
}
.mpp svg{width:15px;height:15px;fill:#111}

.skel{height:58px;border-radius:14px;background:linear-gradient(90deg,rgba(255,255,255,.05) 25%,rgba(255,255,255,.12) 50%,rgba(255,255,255,.05) 75%);background-size:200% 100%;animation:shimmer 1.15s infinite;margin-bottom:7px}
@keyframes shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
`;

function buildStudioBodyAndScript({
    publicBaseUrl = 'https://api-diezy.clutch.ai.id',
    botName = 'Reze AI',
    userName = 'Listener',
    sessionKey = '',
    pack = null,
    startTab = 'pl',
    isCard = true
} = {}) {
    const active = pack?.activeTrack || null;
    const accent = active?.accent || '214,174,148';
    const apiBase = `${String(publicBaseUrl).replace(/\/$/, '')}/spotifyv2`;
    const wsUrl = apiBase.replace(/^https:/, 'wss:').replace(/^http:/, 'ws:');

    const stripTrack = (t) => ({
        id: t.id,
        title: t.title,
        artist: t.artist,
        album: t.album || '',
        year: t.year || '',
        durationMs: t.durationMs || 180000,
        url: t.url || '',
        coverUrl: t.coverUrl || '',
        thumb: t.thumb || '',
        accent: t.accent || '214,174,148',
        inPlaylist: Boolean(t.inPlaylist),
        ready: Boolean(t.ready),
        fullReady: Boolean(t.fullReady),
        cached: Boolean(t.cached)
    });

    const compactTracks = (pack?.tracks || []).map(stripTrack);
    const compactPlaylist = (pack?.playlist || []).map(stripTrack);
    const resolvedTab = (startTab === 'np' || startTab === 'lyr' || startTab === 'pl')
        ? startTab
        : (pack?.startTab || (active ? 'np' : 'pl'));

    const cfg = safeJson({
        key: String(sessionKey || ''),
        apiBase,
        wsUrl,
        isCard: Boolean(isCard),
        initQuery: pack?.query || '',
        mode: pack?.mode || 'playlist',
        isEmptyPlaylist: Boolean(pack?.isEmptyPlaylist),
        toastMsg: pack?.toastMsg || '',
        tracks: compactTracks,
        playlist: compactPlaylist,
        activeId: active?.id || '',
        activeHdCover: active?.hdCover || active?.thumb || '',
        initLyrics: pack?.initLyrics || null,
        startTab: resolvedTab,
        botName,
        userName
    });

    const embedAudioJson = safeJson(pack?.embedAudios || {});
    const embedLyricsJson = safeJson(pack?.embedLyrics || {});
    const initBgCover = active?.hdCover || active?.thumb || '';

    const bodyMarkup = `
<div class="scene">
  <div class="card-3d" id="card-3d">
    <div class="ios-card" id="shell">
      <div class="amb-bg" id="amb-bg"${initBgCover ? ` style="background-image:url('${escHtml(initBgCover)}')"` : ''}></div>
      <div class="amb-scrim"></div>
      <div class="glint" id="glint"></div>
      <audio id="aud" preload="auto" playsinline style="display:none"></audio>

      <div class="inner">
        <div class="top-bar">
          <div class="pill-sm ready" id="conn-pill"><span class="dot"></span><span id="cstat">READY</span></div>
          <div class="grabber"></div>
          <button type="button" class="pill-sm" id="btn-save-pl" title="Simpan ke Playlist">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
            <span id="save-pl-txt">Playlist</span>
          </button>
        </div>

        <!-- VIEW 1: IPHONE 3D NOW PLAYING -->
        <div class="view ${resolvedTab === 'np' ? 'on' : ''}" id="v-np">
          <div class="art-stage" id="art-stage">
            <div class="art-shadow"></div>
            <div class="art-card" id="art-card">
              <div id="art-box" style="width:100%;height:100%;display:flex;align-items:center;justify-content:center"></div>
              <div class="art-gloss"></div>
              <div class="art-glyph" id="art-glyph"></div>
            </div>
          </div>

          <div class="np-row">
            <div class="np-meta">
              <div class="mq" id="np-mq"><div class="mi"><span id="np-t1">${escHtml(active?.title || 'Belum Ada Lagu')}</span><span id="np-t2">${escHtml(active?.title || 'Belum Ada Lagu')}</span></div></div>
              <div class="np-artist" id="np-artist">${escHtml(active?.artist || 'Ketik .spotifyv2 <judul>')}</div>
            </div>
            <div class="ios-eq" id="ios-eq" title="Visual Audio & Lirik"><i></i><i></i><i></i><i></i><i></i><i></i></div>
          </div>

          <div class="lyr-peek" id="lyr-peek">
            <span class="lyr-peek-txt" id="mlyr-cur">Ketuk Play untuk memutar audio</span>
            <span class="lyr-peek-tag" id="np-stat-tag">LIRIK</span>
          </div>

          <div class="dl-bar" id="dl-bar"><div class="dl-fill" id="dl-fill"></div></div>

          <div class="seek-wrap">
            <input type="range" class="ios-seek" id="seek" min="0" max="100" step="0.1" value="0">
            <div class="times"><span id="t-cur">0:00</span><span id="t-rem">-0:00</span></div>
          </div>

          <div class="ctrls">
            <button type="button" class="ibtn" id="btn-prev" aria-label="Sebelumnya">
              <svg viewBox="0 0 24 24"><path d="M11.6 16.9L4.7 12.6a.7.7 0 0 1 0-1.2l6.9-4.3a.7.7 0 0 1 1.1.6v8.6a.7.7 0 0 1-1.1.6zm8 0l-6.9-4.3a.7.7 0 0 1 0-1.2l6.9-4.3a.7.7 0 0 1 1.1.6v8.6a.7.7 0 0 1-1.1.6z"/></svg>
            </button>
            <button type="button" class="pp-btn" id="btn-pp" aria-label="Putar / Jeda">
              <svg id="ic-play" viewBox="0 0 24 24"><path d="M8.2 5.4v13.2a1 1 0 0 0 1.53.85l10.2-6.6a1 1 0 0 0 0-1.7L9.73 4.55A1 1 0 0 0 8.2 5.4z"/></svg>
              <svg id="ic-pause" viewBox="0 0 24 24" style="display:none"><rect x="6.2" y="4.8" width="4.2" height="14.4" rx="1.6"/><rect x="13.6" y="4.8" width="4.2" height="14.4" rx="1.6"/></svg>
            </button>
            <button type="button" class="ibtn" id="btn-next" aria-label="Berikutnya">
              <svg viewBox="0 0 24 24"><path d="M12.4 16.9l6.9-4.3a.7.7 0 0 0 0-1.2l-6.9-4.3a.7.7 0 0 0-1.1.6v8.6a.7.7 0 0 0 1.1.6zm-8 0l6.9-4.3a.7.7 0 0 0 0-1.2L4.4 7.1a.7.7 0 0 0-1.1.6v8.6a.7.7 0 0 0 1.1.6z"/></svg>
            </button>
          </div>

          <div class="vol-row">
            <button type="button" class="vol-ic" id="vol-ic" aria-label="Volume rendah">
              <svg id="vol-svg-l" viewBox="0 0 24 24"><path d="M11 5.5L6.5 9.2H3.5A1.5 1.5 0 0 0 2 10.7v2.6a1.5 1.5 0 0 0 1.5 1.5h3L11 18.5a.8.8 0 0 0 1.3-.6V6.1a.8.8 0 0 0-1.3-.6z"/></svg>
            </button>
            <input type="range" class="ios-vol" id="vol" min="0" max="100" value="92">
            <button type="button" class="vol-ic" id="vol-max" aria-label="Volume penuh">
              <svg viewBox="0 0 24 24"><path d="M11 5.5L6.5 9.2H3.5A1.5 1.5 0 0 0 2 10.7v2.6a1.5 1.5 0 0 0 1.5 1.5h3L11 18.5a.8.8 0 0 0 1.3-.6V6.1a.8.8 0 0 0-1.3-.6z"/><path d="M15.4 8.6a1 1 0 0 1 1.4.1 5 5 0 0 1 0 6.6 1 1 0 1 1-1.5-1.3 3 3 0 0 0 0-4 1 1 0 0 1 .1-1.4zm2.8-2.8a1 1 0 0 1 1.4.1 9 9 0 0 1 0 12.2 1 1 0 1 1-1.5-1.3 7 7 0 0 0 0-9.6 1 1 0 0 1 .1-1.4z"/></svg>
            </button>
          </div>
        </div>

        <!-- VIEW 2: VISUAL LIRIK CANGGIH (APPLE MUSIC 3D SYNCED LYRICS) -->
        <div class="view ${resolvedTab === 'lyr' ? 'on' : ''}" id="v-lyr">
          <div class="lyr-hdr">
            <div class="lyr-mini-art" id="lyr-mini-art"></div>
            <div class="lyr-meta">
              <div class="lyr-t" id="lyr-title">Lirik Lagu</div>
              <div class="lyr-a" id="lyr-artist">Pilih lagu terlebih dahulu</div>
            </div>
            <span class="lyr-badge" id="lyr-badge">SYNCED</span>
            <button type="button" class="lyr-ctl" id="lyr-mini-pp" aria-label="Play/Pause"></button>
          </div>

          <div class="lyr-stage">
            <div class="lyr-box" id="lyr-box">
              <div class="empty-pl" style="height:260px"><h4>Belum Ada Lirik</h4><p>Putar lagu lewat <b>.spotifyv2 &lt;judul&gt;</b> atau pilih dari Playlist untuk menampilkan visual lirik 3D.</p></div>
            </div>
            <button type="button" class="lyr-follow" id="lyr-follow"><i></i>Ikuti Lirik</button>
          </div>

          <div class="lyr-bar">
            <div style="display:flex;gap:5px">
              <button type="button" class="sbtn2" id="lyr-up" aria-label="Gulir atas"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15l6-6 6 6"/></svg></button>
              <button type="button" class="sbtn2" id="lyr-dn" aria-label="Gulir bawah"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button>
              <button type="button" class="sbtn2" id="lyr-sz">A-/A+</button>
            </div>
            <div style="display:flex;align-items:center;gap:5px">
              <span style="font-size:10px;font-weight:700;color:rgba(255,255,255,.72);font-variant-numeric:tabular-nums" id="lyr-off">0.0s</span>
              <button type="button" class="sbtn2" id="lyr-m">-0.5s</button>
              <button type="button" class="sbtn2" id="lyr-p">+0.5s</button>
            </div>
          </div>
        </div>

        <!-- VIEW 3: PERSONAL PLAYLIST (NO SEARCH INPUT!) -->
        <div class="view ${resolvedTab === 'pl' ? 'on' : ''}" id="v-pl">
          <div class="toast" id="toast"></div>
          <div class="pl-hdr">
            <div>
              <div class="pl-title">Playlist Saya</div>
              <div class="pl-sub" id="pl-count">0 lagu tersimpan</div>
            </div>
            <div class="pl-acts">
              <button type="button" class="shuf-btn" id="btn-shuf-pl">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/></svg>
                Acak
              </button>
            </div>
          </div>

          <div class="pl-list" id="pl-list"></div>

          <div class="mbar" id="minibar">
            <div class="mart" id="mb-art"></div>
            <div class="mmeta"><div class="mt" id="mb-t">-</div><div class="ma" id="mb-a">-</div></div>
            <button type="button" class="mpp" id="mb-pp" aria-label="Putar / Jeda"></button>
          </div>
        </div>

        <!-- BOTTOM IOS DOCK -->
        <div class="ios-dock">
          <button type="button" class="dock-ic ${resolvedTab === 'lyr' ? 'on' : ''}" id="dock-lyr" title="Visual Lirik 3D">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/></svg>
          </button>

          <button type="button" class="airplay-pill ${resolvedTab === 'np' ? 'on' : ''}" id="dock-airplay" title="iPhone Audio &amp; Efek 3D">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M5 17H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-1"/><path d="M12 15l5 6H7l5-6z"/></svg>
            <span id="airplay-lbl">iPhone</span>
          </button>

          <button type="button" class="dock-ic ${resolvedTab === 'pl' ? 'on' : ''}" id="dock-pl" title="Daftar Playlist">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></svg>
            <span class="dock-badge" id="pl-badge">0</span>
          </button>
        </div>

        <!-- IOS AUDIO FX & CONTROL SHEET -->
        <div class="fx-sheet" id="fx-sheet">
          <div class="fx-hdr">
            <span class="fx-title">iPhone 3D Spatial &amp; Audio</span>
            <button type="button" class="fx-close" id="fx-close">&times;</button>
          </div>
          <div class="fx-grid">
            <button type="button" class="fx-btn" id="fx-bass">Bass Boost</button>
            <button type="button" class="fx-btn" id="fx-vocal">Vocal Clear</button>
            <button type="button" class="fx-btn" id="fx-8d">Spatial 8D</button>
            <button type="button" class="fx-btn" id="fx-loop">Repeat</button>
            <button type="button" class="fx-btn" id="btn-rw">-10 Detik</button>
            <button type="button" class="fx-btn" id="btn-ff">+10 Detik</button>
          </div>
          <div class="fx-row2">
            <button type="button" class="fx-btn" id="fx-spd" style="padding:0 12px">Speed 1x</button>
            <span class="fx-sub" id="np-status">Siap diputar</span>
            <button type="button" class="upg-btn" id="btn-upg">Studio 192K</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>

<script>
(function(){
  var CFG = ${cfg};
  var EMBED_AUDIO = ${embedAudioJson};
  var EMBED_LYRICS = ${embedLyricsJson};
  var API_BASE = CFG.isCard ? CFG.apiBase : (location.pathname.indexOf('/spotifyv2') === 0 ? (location.origin + '/spotifyv2') : location.origin);
  var WS_URL = CFG.isCard ? CFG.wsUrl : API_BASE.replace(/^https:/, 'wss:').replace(/^http:/, 'ws:');
  var $ = function(id){ return document.getElementById(id); };

  var NOTE_SVG = '<svg class="ph" viewBox="0 0 24 24"><path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z"/></svg>';
  var PLAY_SVG = '<svg viewBox="0 0 24 24"><path d="M8.2 5.4v13.2a1 1 0 0 0 1.53.85l10.2-6.6a1 1 0 0 0 0-1.7L9.73 4.55A1 1 0 0 0 8.2 5.4z"/></svg>';
  var PAUSE_SVG = '<svg viewBox="0 0 24 24"><rect x="6.2" y="4.8" width="4.2" height="14.4" rx="1.6"/><rect x="13.6" y="4.8" width="4.2" height="14.4" rx="1.6"/></svg>';
  var LYR_ICO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><path d="M4 6h16M4 12h11M4 18h8"/></svg>';
  var DEL_ICO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>';

  var curList = Array.isArray(CFG.tracks) ? CFG.tracks.slice() : [];
  var savedPlaylist = Array.isArray(CFG.playlist) ? CFG.playlist.slice() : [];
  var activeTrack = curList.find(function(t){ return t.id === CFG.activeId; }) || curList[0] || null;
  var activeTab = CFG.startTab || (activeTrack ? 'np' : 'pl');
  var showRemainingTime = true;
  var fxOpen = false;

  var ws = null, wsReady = false, wsTimer = null, pingTimer = null, wsRetries = 0;
  var playSeq = 0, playFallbackTimer = null, toastTimer = null, glyphTimer = null;
  var chunkState = null, upgradeState = null, upgradeReqSeq = 0, pendingWsPlay = null;
  var rafId = 0, heightTimer = null, lastReportedH = 0;

  // ---- DUAL-ENGINE AUDIO STATE ----
  var aud = $('aud');
  var actx = null, bassF = null, vocalF = null, airF = null, panner = null, limiter = null, gainNode = null, analyser = null, freqData = null;
  var engine = 'none';
  var waBuf = null, waSrc = null, waPlaying = false, waOffset = 0, waStartCtxTime = 0;
  var elBlobUrl = '';
  var loadedTrackId = '', loadedIsFull = false;
  var decodedCache = {}, rawFullCache = {}, pendingSeekAfterUpgrade = null;

  var vol = 0.92, muted = false, loopOn = false, speeds = [1, 1.25, 1.5, 0.75], spdIdx = 0;
  var fxState = { bass: false, vocal: false, s8d: false };
  var lyricState = { trackId: '', title: '', artist: '', synced: [], plain: '', stanzas: [] };
  var lyricOffset = 0, lastLyrIdx = -1, lyrUserPausedUntil = 0, lyrSizeIdx = 1, lyrSizes = ['sz-sm', '', 'sz-lg'];
  var lyrLineNodes = [], lyrWordGroups = [];

  function fmt(sec){
    sec = Math.max(0, Math.floor(Number(sec) || 0));
    return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
  }
  function setAccent(rgb){ if (rgb) document.documentElement.style.setProperty('--rgb', rgb); }
  function setConnUi(text, cls){
    $('cstat').textContent = text;
    $('conn-pill').className = 'pill-sm' + (cls ? (' ' + cls) : '');
  }
  function showToast(txt){
    var el = $('toast'); if (!el || !txt) return;
    el.textContent = txt; el.className = 'toast show';
    clearTimeout(toastTimer); toastTimer = setTimeout(function(){ el.className = 'toast'; }, 3400);
  }
  function reportHeightNow(){
    try {
      var card = $('shell');
      if (!card) return;
      var h = Math.ceil(card.getBoundingClientRect().height) + 18;
      if (!h || Math.abs(h - lastReportedH) < 2) return;
      lastReportedH = h;
      if (window.AndroidBridge && typeof window.AndroidBridge.updateSize === 'function'){
        window.AndroidBridge.updateSize(h);
      }
      if (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.updateSize){
        window.webkit.messageHandlers.updateSize.postMessage(h);
      }
    } catch(e){}
  }
  function scheduleHeightReport(){
    clearTimeout(heightTimer);
    heightTimer = setTimeout(reportHeightNow, 45);
  }
  function setDlProgress(pct, show){
    var bar = $('dl-bar'), fill = $('dl-fill');
    if (!bar || !fill) return;
    bar.className = show ? 'dl-bar show' : 'dl-bar';
    fill.style.width = Math.max(0, Math.min(100, pct || 0)) + '%';
  }
  function hasEmbed(id){ return Boolean(id && EMBED_AUDIO && EMBED_AUDIO[id] && EMBED_AUDIO[id].b64); }
  function isTrackSaved(id){ return Boolean(id && savedPlaylist.some(function(x){ return x.id === id; })); }

  function updateSaveBtnUi(){
    var saved = activeTrack && isTrackSaved(activeTrack.id);
    var btn = $('btn-save-pl');
    btn.className = 'pill-sm' + (saved ? ' saved' : '');
    btn.innerHTML = saved
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg><span>Tersimpan</span>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg><span>Playlist</span>';
    btn.style.display = activeTrack ? 'inline-flex' : 'none';
    var cnt = savedPlaylist.length;
    $('pl-badge').textContent = String(cnt);
    $('pl-badge').className = 'dock-badge' + (cnt > 0 ? ' show' : '');
  }

  function b64ToArrayBuffer(b64){
    var bin = atob(b64), len = bin.length, u8 = new Uint8Array(len);
    for (var i = 0; i < len; i++) u8[i] = bin.charCodeAt(i);
    return u8.buffer;
  }

  function ensureAudioCtx(){
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!actx){
      try {
        actx = new AC();
        bassF = actx.createBiquadFilter(); bassF.type = 'lowshelf'; bassF.frequency.value = 95; bassF.gain.value = 0;
        vocalF = actx.createBiquadFilter(); vocalF.type = 'peaking'; vocalF.frequency.value = 2900; vocalF.Q.value = 1.05; vocalF.gain.value = 0.6;
        airF = actx.createBiquadFilter(); airF.type = 'highshelf'; airF.frequency.value = 9200; airF.gain.value = 1.2;
        panner = actx.createStereoPanner ? actx.createStereoPanner() : null;
        limiter = actx.createDynamicsCompressor ? actx.createDynamicsCompressor() : null;
        if (limiter){ limiter.threshold.value = -0.6; limiter.knee.value = 4; limiter.ratio.value = 3.5; limiter.attack.value = 0.005; limiter.release.value = 0.14; }
        gainNode = actx.createGain(); gainNode.gain.value = muted ? 0 : vol;
        analyser = actx.createAnalyser(); analyser.fftSize = 64; analyser.smoothingTimeConstant = 0.76;
        freqData = new Uint8Array(analyser.frequencyBinCount);

        var n = bassF;
        n.connect(vocalF); n = vocalF;
        n.connect(airF); n = airF;
        if (panner){ n.connect(panner); n = panner; }
        if (limiter){ n.connect(limiter); n = limiter; }
        n.connect(gainNode); gainNode.connect(analyser); analyser.connect(actx.destination);
      } catch(e){ actx = null; return null; }
    }
    if (actx && actx.state === 'suspended'){
      try { actx.resume(); } catch(e){}
    }
    return actx;
  }

  function applyFx(){
    if (bassF) bassF.gain.value = fxState.bass ? 6.5 : 0;
    if (vocalF) vocalF.gain.value = fxState.vocal ? 3.8 : 0.6;
    if (airF) airF.gain.value = fxState.vocal ? 2.6 : 1.2;
    if (panner && !fxState.s8d) panner.pan.value = 0;
  }

  function isPlayingNow(){
    if (engine === 'wa') return waPlaying;
    if (engine === 'el') return !aud.paused && !aud.ended && aud.readyState >= 2;
    return false;
  }
  function getCurTime(){
    if (engine === 'wa' && waBuf){
      if (!waPlaying) return Math.max(0, Math.min(waOffset, waBuf.duration));
      var p = waOffset + (actx.currentTime - waStartCtxTime) * speeds[spdIdx];
      if (loopOn && waBuf.duration > 0) p = p % waBuf.duration;
      return Math.max(0, Math.min(p, waBuf.duration));
    }
    if (engine === 'el') return aud.currentTime || 0;
    return 0;
  }
  function getTrackFullDurationSec(){
    return (activeTrack && activeTrack.durationMs) ? (activeTrack.durationMs / 1000) : 0;
  }
  function getTotalTime(){
    if (engine === 'wa' && waBuf){
      var fullD = getTrackFullDurationSec();
      if (!loadedIsFull && fullD > waBuf.duration + 2) return fullD;
      return waBuf.duration;
    }
    if (engine === 'el' && isFinite(aud.duration) && aud.duration > 0){
      var fullEl = getTrackFullDurationSec();
      if (!loadedIsFull && fullEl > aud.duration + 2) return fullEl;
      return aud.duration;
    }
    return getTrackFullDurationSec();
  }

  function syncPlayUi(){
    var playing = isPlayingNow();
    $('shell').className = 'ios-card' + (playing ? ' is-playing' : '');
    $('ic-play').style.display = playing ? 'none' : 'block';
    $('ic-pause').style.display = playing ? 'block' : 'none';
    $('mb-pp').innerHTML = playing ? PAUSE_SVG : PLAY_SVG;
    $('lyr-mini-pp').innerHTML = playing ? PAUSE_SVG : PLAY_SVG;
    var showUpg = Boolean(activeTrack && loadedTrackId === activeTrack.id && !loadedIsFull && wsReady);
    $('btn-upg').className = 'upg-btn' + (showUpg ? ' show' : '');
  }

  function flashGlyph(playing){
    var g = $('art-glyph'); if (!g) return;
    g.innerHTML = playing ? PAUSE_SVG : PLAY_SVG;
    g.className = 'art-glyph pop';
    clearTimeout(glyphTimer);
    glyphTimer = setTimeout(function(){ g.className = 'art-glyph'; }, 550);
  }

  function stopWaNode(){
    if (waSrc){
      try { waSrc.onended = null; waSrc.stop(); } catch(e){}
      try { waSrc.disconnect(); } catch(e){}
      waSrc = null;
    }
  }
  function stopAllPlayback(){
    stopWaNode();
    waPlaying = false;
    try { aud.pause(); } catch(e){}
    syncPlayUi();
    renderFrameOnce(0);
  }

  function startWaAt(offsetSec){
    var ctx = ensureAudioCtx();
    if (!ctx || !waBuf) return false;
    stopWaNode();
    var off = Math.max(0, Math.min(offsetSec || 0, Math.max(0, waBuf.duration - 0.05)));
    var src = ctx.createBufferSource();
    src.buffer = waBuf;
    src.playbackRate.value = speeds[spdIdx];
    src.loop = loopOn;
    src.connect(bassF);
    src.onended = function(){
      if (waSrc !== src) return;
      if (waPlaying && !loopOn){
        var cur = getCurTime();
        if (cur >= waBuf.duration - 0.35){
          waPlaying = false;
          var fullD = getTrackFullDurationSec();
          if (!loadedIsFull && activeTrack && fullD > waBuf.duration + 2){
            waOffset = waBuf.duration;
            pendingSeekAfterUpgrade = { trackId: activeTrack.id, sec: waBuf.duration, resume: true };
            $('np-status').textContent = 'Melanjutkan Studio 192K...';
            syncPlayUi();
            renderFrameOnce(0);
            if (wsReady) triggerSilentStudioUpgrade(activeTrack);
            else connectWs();
            return;
          }
          waOffset = 0;
          syncPlayUi();
          renderFrameOnce(0);
          if (curList.length > 1) playRelativeTrack(1, false);
          else $('np-status').textContent = 'Selesai diputar';
        }
      }
    };
    waSrc = src;
    waOffset = off;
    waStartCtxTime = ctx.currentTime;
    waPlaying = true;
    engine = 'wa';
    try {
      src.start(0, off);
      if (ctx.state === 'suspended') ctx.resume();
    } catch(e){
      waPlaying = false;
      return false;
    }
    applyFx();
    $('np-status').textContent = loadedIsFull ? 'Studio 192K HQ' : 'Instant HD';
    syncPlayUi();
    ensureLoop();
    return true;
  }

  function pausePlayback(){
    if (engine === 'wa'){
      if (!waPlaying) return;
      waOffset = getCurTime();
      stopWaNode();
      waPlaying = false;
      $('np-status').textContent = 'Dijeda';
      syncPlayUi();
      renderFrameOnce(0);
      return;
    }
    if (engine === 'el'){
      aud.pause();
      $('np-status').textContent = 'Dijeda';
      syncPlayUi();
      renderFrameOnce(0);
    }
  }

  function resumePlayback(){
    ensureAudioCtx();
    if (engine === 'wa' && waBuf){
      if (waOffset >= waBuf.duration - 0.3) waOffset = 0;
      startWaAt(waOffset);
      return;
    }
    if (engine === 'el' && aud.src){
      var pr = aud.play();
      if (pr && pr.catch) pr.catch(function(){ $('np-status').textContent = 'Ketuk tombol Play'; });
      return;
    }
    if (activeTrack) playTrack(activeTrack, true, false);
  }

  function seekTo(sec){
    var d = getTotalTime();
    if (!d) return;
    var target = Math.max(0, Math.min(d - 0.08, sec));
    if (engine === 'wa' && waBuf){
      if (!loadedIsFull && target >= waBuf.duration - 0.15 && activeTrack){
        var keepPlay = waPlaying;
        stopWaNode();
        waPlaying = false;
        waOffset = Math.min(target, waBuf.duration);
        pendingSeekAfterUpgrade = { trackId: activeTrack.id, sec: target, resume: keepPlay };
        $('np-status').textContent = 'Memuat lanjutan 192K...';
        syncPlayUi();
        if (wsReady) triggerSilentStudioUpgrade(activeTrack);
        else connectWs();
        lastLyrIdx = -1;
        syncLyrics(target);
        renderFrameOnce(0);
        return;
      }
      if (waPlaying) startWaAt(target);
      else waOffset = target;
    } else if (engine === 'el' && isFinite(aud.duration) && aud.duration > 0){
      aud.currentTime = target;
    }
    lastLyrIdx = -1;
    syncLyrics(target);
    renderFrameOnce(0);
  }

  function fallbackElementPlay(ab, tr, isFull, shouldAutoplay, mime){
    stopWaNode(); waPlaying = false; waBuf = null;
    if (elBlobUrl){ try { URL.revokeObjectURL(elBlobUrl); } catch(e){} }
    var blob = new Blob([ab], { type: mime || 'audio/mpeg' });
    elBlobUrl = URL.createObjectURL(blob);
    engine = 'el';
    loadedTrackId = tr.id;
    loadedIsFull = Boolean(isFull);
    aud.src = elBlobUrl;
    aud.playbackRate = speeds[spdIdx];
    aud.loop = loopOn;
    aud.volume = muted ? 0 : vol;
    setDlProgress(100, false);
    if (shouldAutoplay){
      var p;
      try { p = aud.play(); } catch(e){ p = null; }
      if (p && p.catch) p.catch(function(){ $('np-status').textContent = 'Siap • Ketuk Play'; });
    } else {
      $('np-status').textContent = 'Siap diputar';
    }
    syncPlayUi();
    renderFrameOnce(0);
  }

  function decodeAndLoadArrayBuffer(ab, tr, isFull, shouldAutoplay, myPlaySeq, mime){
    if (myPlaySeq && myPlaySeq !== playSeq) return;
    var ctx = ensureAudioCtx();
    if (!ctx){
      fallbackElementPlay(ab, tr, isFull, shouldAutoplay, mime);
      return;
    }
    var settled = false;
    function onDecoded(audioBuf){
      if (settled) return; settled = true;
      if (myPlaySeq && myPlaySeq !== playSeq) return;
      decodedCache[tr.id] = { buf: audioBuf, full: Boolean(isFull), mime: mime || '' };
      try { aud.pause(); } catch(e){}
      waBuf = audioBuf;
      waOffset = 0;
      engine = 'wa';
      loadedTrackId = tr.id;
      loadedIsFull = Boolean(isFull);
      setDlProgress(100, false);
      updateTimeLabels(0, getTotalTime());
      if (shouldAutoplay){
        startWaAt(0);
      } else {
        $('np-status').textContent = isFull ? 'Studio 192K Siap' : 'Instant HD Siap';
        syncPlayUi();
        renderFrameOnce(0);
      }
      if (!isFull && wsReady && ws && ws.readyState === 1){
        triggerSilentStudioUpgrade(tr);
      }
    }
    function onDecodeFail(){
      if (settled) return; settled = true;
      if (myPlaySeq && myPlaySeq !== playSeq) return;
      fallbackElementPlay(ab, tr, isFull, shouldAutoplay, mime);
    }
    try {
      var copy = ab.slice(0);
      var maybeP = ctx.decodeAudioData(copy, onDecoded, onDecodeFail);
      if (maybeP && typeof maybeP.then === 'function'){
        maybeP.then(onDecoded).catch(onDecodeFail);
      }
    } catch(e){
      onDecodeFail();
    }
  }

  aud.onplay = function(){
    syncPlayUi();
    $('np-status').textContent = loadedIsFull ? 'Studio 192K HQ' : 'Instant HD';
    ensureLoop();
  };
  aud.onpause = function(){
    if (engine === 'el'){ syncPlayUi(); renderFrameOnce(0); if (aud.readyState >= 2 && !aud.ended) $('np-status').textContent = 'Dijeda'; }
  };
  aud.onended = function(){
    if (engine === 'el'){
      syncPlayUi();
      renderFrameOnce(0);
      if (!loopOn && curList.length > 1) playRelativeTrack(1, false);
      else $('np-status').textContent = 'Selesai diputar';
    }
  };

  function toggleFxSheet(force){
    fxOpen = typeof force === 'boolean' ? force : !fxOpen;
    $('fx-sheet').className = 'fx-sheet' + (fxOpen ? ' show' : '');
    scheduleHeightReport();
  }
  $('fx-close').onclick = function(){ toggleFxSheet(false); };

  function switchTab(tab){
    if (tab === 'np' && !activeTrack && curList.length){
      activeTrack = curList[0];
      updatePlayerMeta(activeTrack, '');
    }
    activeTab = tab;
    toggleFxSheet(false);
    ['np','lyr','pl'].forEach(function(k){
      $('v-' + k).className = 'view' + (k === tab ? ' on' : '');
    });
    $('dock-lyr').className = 'dock-ic' + (tab === 'lyr' ? ' on' : '');
    $('dock-pl').className = 'dock-ic' + (tab === 'pl' ? ' on' : '');
    $('airplay-lbl').textContent = tab === 'np' ? 'iPhone' : 'Player';
    $('dock-airplay').className = 'airplay-pill' + (tab === 'np' ? ' on' : '');
    $('minibar').className = (activeTrack && tab === 'pl') ? 'mbar show' : 'mbar';
    if (tab === 'lyr'){
      lyrUserPausedUntil = 0;
      $('lyr-follow').className = 'lyr-follow';
      $('lyr-box').classList.remove('browsing');
      setTimeout(function(){ centerActiveLyric(true); }, 40);
    }
    if (tab === 'np') setTimeout(checkMarquee, 60);
    scheduleHeightReport();
  }

  $('dock-lyr').onclick = function(){ switchTab(activeTab === 'lyr' ? 'np' : 'lyr'); };
  $('dock-pl').onclick = function(){ switchTab(activeTab === 'pl' ? (activeTrack ? 'np' : 'pl') : 'pl'); };
  $('dock-airplay').onclick = function(){
    if (activeTab !== 'np'){
      if (!activeTrack && !curList.length){
        showToast('Playlist kosong. Ketik .spotifyv2 <judul>');
        return;
      }
      switchTab('np');
    } else {
      toggleFxSheet();
    }
  };
  $('lyr-peek').onclick = function(){ switchTab('lyr'); };
  $('ios-eq').onclick = function(){ switchTab('lyr'); };
  $('minibar').onclick = function(){ switchTab('np'); };

  function togglePlay(){
    ensureAudioCtx();
    if (!activeTrack){ switchTab('pl'); return; }
    if (loadedTrackId !== activeTrack.id || engine === 'none'){
      playTrack(activeTrack, true, false);
      return;
    }
    if (isPlayingNow()){
      pausePlayback();
      flashGlyph(false);
    } else {
      resumePlayback();
      flashGlyph(true);
    }
  }

  // ---- ADVANCED 3D APPLE-MUSIC LYRICS ENGINE ----
  function centerActiveLyric(instant){
    if (activeTab !== 'lyr') return;
    if (Date.now() < lyrUserPausedUntil) return;
    var box = $('lyr-box');
    if (!box || lastLyrIdx < 0 || !lyrLineNodes[lastLyrIdx]) return;
    var node = lyrLineNodes[lastLyrIdx];
    var target = Math.max(0, node.offsetTop - (box.clientHeight * 0.34) + (node.offsetHeight * 0.5));
    if (instant){
      var prevBeh = box.style.scrollBehavior;
      box.style.scrollBehavior = 'auto';
      box.scrollTop = target;
      box.style.scrollBehavior = prevBeh || '';
    } else {
      box.scrollTop = target;
    }
  }

  function applyLyrics(tr, lyr){
    lyricState = {
      trackId: tr ? tr.id : '',
      title: (lyr && lyr.title) || (tr ? tr.title : 'Lirik Lagu'),
      artist: (lyr && lyr.artist) || (tr ? tr.artist : ''),
      synced: (lyr && Array.isArray(lyr.synced)) ? lyr.synced : [],
      plain: (lyr && lyr.plain) ? lyr.plain : '',
      stanzas: (lyr && Array.isArray(lyr.stanzas)) ? lyr.stanzas : []
    };
    lastLyrIdx = -1;
    lyrUserPausedUntil = 0;
    lyrLineNodes = [];
    lyrWordGroups = [];
    $('lyr-follow').className = 'lyr-follow';
    $('lyr-box').classList.remove('browsing');
    $('lyr-title').textContent = lyricState.title;
    $('lyr-artist').textContent = lyricState.artist || '-';
    var box = $('lyr-box');
    box.innerHTML = '';
    box.scrollTop = 0;

    if (lyricState.synced.length){
      $('lyr-badge').textContent = '3D SYNC';
      lyricState.synced.forEach(function(ln){
        var d = document.createElement('div');
        if (ln.interlude){
          d.className = 'lline interlude' + (ln.stanza ? ' stanza' : '');
          d.innerHTML = '<i></i><i></i><i></i>';
          lyrWordGroups.push([]);
        } else {
          d.className = 'lline' + (ln.stanza ? ' stanza' : '');
          var words = String(ln.x || '').split(/(\s+)/);
          var wEls = [];
          words.forEach(function(tok){
            if (!tok) return;
            if (/^\s+$/.test(tok)){
              d.appendChild(document.createTextNode(tok));
            } else {
              var sp = document.createElement('span');
              sp.className = 'lw';
              sp.textContent = tok;
              d.appendChild(sp);
              wEls.push(sp);
            }
          });
          lyrWordGroups.push(wEls);
          d.onclick = function(){
            if (activeTrack && lyricState.trackId === activeTrack.id){
              ensureAudioCtx();
              lyrUserPausedUntil = 0;
              $('lyr-follow').className = 'lyr-follow';
              $('lyr-box').classList.remove('browsing');
              seekTo(Math.max(0, ln.t - lyricOffset));
            }
          };
        }
        box.appendChild(d);
        lyrLineNodes.push(d);
      });
      var firstTxt = lyricState.synced.find(function(l){ return !l.interlude && l.x; });
      $('mlyr-cur').textContent = firstTxt ? firstTxt.x : 'Instrumental...';
      syncLyrics(getCurTime(), true);
      return;
    }

    var stanzas = lyricState.stanzas;
    if (!stanzas.length && lyricState.plain){
      var rawBlocks = lyricState.plain.replace(/\\r\\n/g, '\\n').split(/\\n{2,}/);
      stanzas = rawBlocks.map(function(blk){
        var ls = blk.split('\\n').map(function(x){ return x.trim(); }).filter(Boolean);
        return { label: '', lines: ls };
      }).filter(function(s){ return s.lines.length; });
    }
    if (stanzas.length){
      $('lyr-badge').textContent = 'BAIT LIRIK';
      stanzas.forEach(function(st){
        var blk = document.createElement('div');
        blk.className = 'stanza-blk';
        if (st.label){
          var lb = document.createElement('div');
          lb.className = 'stanza-lbl';
          lb.textContent = st.label;
          blk.appendChild(lb);
        }
        st.lines.forEach(function(lineText){
          var p = document.createElement('div');
          p.className = 'stanza-ln';
          p.textContent = lineText;
          blk.appendChild(p);
        });
        box.appendChild(blk);
      });
      var f0 = stanzas[0] && stanzas[0].lines ? stanzas[0].lines[0] : 'Lirik tersedia';
      $('mlyr-cur').textContent = f0 || 'Lirik tersedia';
      return;
    }

    $('lyr-badge').textContent = 'AUDIO';
    box.innerHTML = '<div class="empty-pl" style="height:250px"><h4>Instrumental / Lirik Belum Tersedia</h4><p>Nikmati audio studio dalam mode iPhone 3D Player.</p></div>';
    $('mlyr-cur').textContent = (tr ? tr.title : 'Audio Studio') + ' • Ketuk untuk lihat';
  }

  function syncLyrics(sec, forceRender){
    if (!lyricState.synced.length) return;
    if (activeTrack && lyricState.trackId !== activeTrack.id) return;
    var t = sec + lyricOffset, arr = lyricState.synced, idx = -1;
    for (var i = 0; i < arr.length; i++){
      if (arr[i].t <= t) idx = i; else break;
    }

    if (idx !== lastLyrIdx || forceRender){
      lastLyrIdx = idx;
      var curItem = idx >= 0 ? arr[idx] : arr[0];
      var firstReal = arr.find(function(l){ return !l.interlude && l.x; });
      if (curItem && !curItem.interlude && curItem.x){
        $('mlyr-cur').textContent = curItem.x;
      } else if (!isPlayingNow() && firstReal){
        $('mlyr-cur').textContent = firstReal.x;
      } else {
        $('mlyr-cur').textContent = 'Instrumental...';
      }

      for (var j = 0; j < lyrLineNodes.length; j++){
        var base = 'lline' + (arr[j].interlude ? ' interlude' : '') + (arr[j].stanza ? ' stanza' : '');
        var dist = idx < 0 ? j : Math.abs(j - idx);
        if (j === idx){
          lyrLineNodes[j].className = base + ' act';
        } else if (idx >= 0 && j < idx){
          lyrLineNodes[j].className = base + (dist === 1 ? ' past d1' : ' past');
        } else if (dist === 1){
          lyrLineNodes[j].className = base + ' d1';
        } else {
          lyrLineNodes[j].className = base + ' d2';
        }
        // Reset word highlight on non-active lines
        if (j !== idx && lyrWordGroups[j] && lyrWordGroups[j].length){
          for (var w = 0; w < lyrWordGroups[j].length; w++){
            lyrWordGroups[j][w].className = 'lw';
          }
        }
      }
      centerActiveLyric(false);
    }

    // 60fps progressive word illumination on active line
    if (idx >= 0 && arr[idx] && !arr[idx].interlude && lyrWordGroups[idx] && lyrWordGroups[idx].length){
      var words = lyrWordGroups[idx];
      var t0 = arr[idx].t;
      var t1 = (idx + 1 < arr.length) ? arr[idx + 1].t : (t0 + 4.5);
      var dur = Math.max(0.8, Math.min(8.5, t1 - t0));
      var prog = Math.max(0, Math.min(1, (t - t0 + 0.12) / dur));
      var litCount = Math.max(1, Math.ceil(prog * words.length));
      for (var k = 0; k < words.length; k++){
        var want = k < litCount ? 'lw lit' : 'lw';
        if (words[k].className !== want) words[k].className = want;
      }
    }
  }

  function pauseAutoLyricScroll(){
    if (!lyricState.synced.length) return;
    lyrUserPausedUntil = Date.now() + 5000;
    $('lyr-follow').className = 'lyr-follow show';
    $('lyr-box').classList.add('browsing');
  }
  $('lyr-box').addEventListener('touchstart', pauseAutoLyricScroll, { passive: true });
  $('lyr-box').addEventListener('wheel', pauseAutoLyricScroll, { passive: true });
  $('lyr-follow').onclick = function(){
    lyrUserPausedUntil = 0;
    this.className = 'lyr-follow';
    $('lyr-box').classList.remove('browsing');
    centerActiveLyric(false);
  };
  $('lyr-up').onclick = function(){ pauseAutoLyricScroll(); $('lyr-box').scrollTop = Math.max(0, $('lyr-box').scrollTop - 165); };
  $('lyr-dn').onclick = function(){ pauseAutoLyricScroll(); $('lyr-box').scrollTop += 165; };
  $('lyr-sz').onclick = function(){
    lyrSizeIdx = (lyrSizeIdx + 1) % lyrSizes.length;
    $('lyr-box').className = 'lyr-box' + (lyrSizes[lyrSizeIdx] ? (' ' + lyrSizes[lyrSizeIdx]) : '') + ($('lyr-box').classList.contains('browsing') ? ' browsing' : '');
    setTimeout(function(){ centerActiveLyric(false); }, 60);
  };
  $('lyr-m').onclick = function(){ lyricOffset = Math.round((lyricOffset - 0.5) * 10) / 10; $('lyr-off').textContent = (lyricOffset >= 0 ? '+' : '') + lyricOffset.toFixed(1) + 's'; lastLyrIdx = -1; syncLyrics(getCurTime(), true); };
  $('lyr-p').onclick = function(){ lyricOffset = Math.round((lyricOffset + 0.5) * 10) / 10; $('lyr-off').textContent = (lyricOffset >= 0 ? '+' : '') + lyricOffset.toFixed(1) + 's'; lastLyrIdx = -1; syncLyrics(getCurTime(), true); };

  function checkMarquee(){
    var mq = $('np-mq'), t1 = $('np-t1');
    if (!mq || !t1) return;
    mq.className = 'mq';
    if (t1.offsetWidth - 42 > mq.clientWidth + 4){
      mq.style.setProperty('--md', Math.max(7.5, t1.offsetWidth / 38) + 's');
      mq.className = 'mq go';
    }
  }

  function updateTimeLabels(cur, tot){
    $('t-cur').textContent = fmt(cur);
    if (showRemainingTime){
      var rem = Math.max(0, tot - cur);
      $('t-rem').textContent = '-' + fmt(rem);
    } else {
      $('t-rem').textContent = fmt(tot);
    }
  }
  $('t-rem').onclick = function(){
    showRemainingTime = !showRemainingTime;
    updateTimeLabels(getCurTime(), getTotalTime());
  };

  function setCoverImages(cov){
    if (cov){
      $('art-box').innerHTML = '<img src="' + cov + '" alt="">';
      $('mb-art').innerHTML = '<img src="' + cov + '" alt="">';
      $('lyr-mini-art').innerHTML = '<img src="' + cov + '" alt="">';
      $('amb-bg').style.backgroundImage = "url('" + cov.replace(/'/g, "\\\\'") + "')";
    } else {
      $('art-box').innerHTML = NOTE_SVG;
      $('mb-art').innerHTML = NOTE_SVG;
      $('lyr-mini-art').innerHTML = NOTE_SVG;
      $('amb-bg').style.backgroundImage = 'none';
    }
  }

  function updatePlayerMeta(tr, hdCoverOverride){
    activeTrack = tr;
    if (!tr) return;
    if (tr.accent) setAccent(tr.accent);
    var t = tr.title || 'Tanpa Judul';
    $('np-t1').textContent = t;
    $('np-t2').textContent = t;
    $('np-artist').textContent = tr.artist || 'Unknown Artist';
    $('mb-t').textContent = t;
    $('mb-a').textContent = tr.artist || '-';
    setCoverImages(hdCoverOverride || tr.thumb || tr.coverUrl || '');
    $('seek').value = 0; $('seek').style.setProperty('--pct', '0%');
    updateTimeLabels(0, (tr.durationMs || 0) / 1000);
    updateSaveBtnUi();
    setTimeout(checkMarquee, 40);
  }

  function fetchAudioViaHttp(tr, myPlaySeq, shouldAutoplay){
    if (myPlaySeq !== playSeq) return;
${isCard ? `    setDlProgress(0, false);
    $('np-status').textContent = 'Menghubungkan koneksi live...';
    syncPlayUi();
    connectWs();
    return;` : `    $('np-status').textContent = 'Memuat Studio 192K...';
    $('mlyr-cur').textContent = 'Menghubungkan audio studio...';
    setDlProgress(28, true);
    var url = API_BASE + '/v2/audio?key=' + encodeURIComponent(CFG.key) +
      '&id=' + encodeURIComponent(tr.id || '') +
      '&title=' + encodeURIComponent(tr.title || '') +
      '&artist=' + encodeURIComponent(tr.artist || '') +
      '&url=' + encodeURIComponent(tr.url || '');

    fetch(url)
      .then(function(r){ if (!r.ok) throw new Error('HTTP ' + r.status); setDlProgress(76, true); return r.arrayBuffer(); })
      .then(function(ab){
        if (myPlaySeq !== playSeq) return;
        decodeAndLoadArrayBuffer(ab, tr, true, shouldAutoplay, myPlaySeq, 'audio/mpeg');
      })
      .catch(function(){
        if (myPlaySeq !== playSeq) return;
        setDlProgress(0, false);
        $('np-status').textContent = 'Offline • Pilih lagu READY atau .spotifyv2 <judul>';
        $('mlyr-cur').textContent = 'Butuh koneksi live • Ketik .spotifyv2 ' + tr.title;
        showToast('Butuh koneksi live atau ketik .spotifyv2 ' + tr.title);
        syncPlayUi();
      });

    if (!EMBED_LYRICS[tr.id]){
      fetch(API_BASE + '/v2/lyrics?key=' + encodeURIComponent(CFG.key) + '&id=' + encodeURIComponent(tr.id || '') + '&title=' + encodeURIComponent(tr.title) + '&artist=' + encodeURIComponent(tr.artist) + '&dur=' + Math.round((tr.durationMs || 0) / 1000))
        .then(function(r){ return r.json(); })
        .then(function(lyr){ if (activeTrack && activeTrack.id === tr.id) applyLyrics(tr, lyr); })
        .catch(function(){});
    }

    if (tr.coverUrl || tr.id){
      fetch(API_BASE + '/v2/cover?key=' + encodeURIComponent(CFG.key) + '&id=' + encodeURIComponent(tr.id || '') + '&url=' + encodeURIComponent(tr.coverUrl || ''))
        .then(function(r){ return r.json(); })
        .then(function(c){
          if (activeTrack && activeTrack.id === tr.id && c && c.cover){
            if (c.accent) setAccent(c.accent);
            setCoverImages(c.cover);
          }
        }).catch(function(){});
    }`}
  }

  function triggerSilentStudioUpgrade(tr){
    if (!tr || !tr.id || !wsReady || !ws || ws.readyState !== 1) return;
    if (decodedCache[tr.id] && decodedCache[tr.id].full) return;
    if (rawFullCache[tr.id]) return;
    if (upgradeState && upgradeState.track && upgradeState.track.id === tr.id) return;
    var uId = -(++upgradeReqSeq);
    upgradeState = { reqId: uId, track: tr, chunks: [], total: 0, mime: 'audio/mpeg' };
    try {
      ws.send(JSON.stringify({
        t: 'v2_play',
        reqId: uId,
        id: tr.id,
        title: tr.title,
        artist: tr.artist,
        url: tr.url || '',
        coverUrl: tr.coverUrl || '',
        durationMs: tr.durationMs || 180000
      }));
    } catch(e){ upgradeState = null; }
  }

  function swapToStudioBuffer(audioBuf, tr){
    if (!audioBuf || !tr) return;
    decodedCache[tr.id] = { buf: audioBuf, full: true, mime: 'audio/mpeg' };
    if (!activeTrack || activeTrack.id !== tr.id) return;
    var resumeReq = (pendingSeekAfterUpgrade && pendingSeekAfterUpgrade.trackId === tr.id) ? pendingSeekAfterUpgrade : null;
    if (resumeReq) pendingSeekAfterUpgrade = null;
    var wasPlaying = isPlayingNow();
    var curPos = resumeReq ? resumeReq.sec : getCurTime();
    var shouldStart = wasPlaying || Boolean(resumeReq && resumeReq.resume);
    loadedTrackId = tr.id;
    loadedIsFull = true;
    waBuf = audioBuf;
    engine = 'wa';
    setDlProgress(100, false);
    if (shouldStart){
      startWaAt(curPos);
    } else {
      waOffset = Math.max(0, Math.min(curPos, Math.max(0, audioBuf.duration - 0.1)));
      updateTimeLabels(waOffset, audioBuf.duration);
      $('np-status').textContent = 'Studio 192K Siap';
      syncPlayUi();
      renderFrameOnce(0);
    }
  }

  function playTrack(tr, userTriggered, forceLiveFull){
    if (!tr) return;
    if (userTriggered) ensureAudioCtx();
    pendingWsPlay = null;
    pendingSeekAfterUpgrade = null;
    updatePlayerMeta(tr, (tr.id === CFG.activeId && CFG.activeHdCover) ? CFG.activeHdCover : '');
    stopAllPlayback();
    if (userTriggered) switchTab('np');
    renderPlaylist();

    if (EMBED_LYRICS && EMBED_LYRICS[tr.id]){
      applyLyrics(tr, EMBED_LYRICS[tr.id]);
    } else if (lyricState.trackId !== tr.id){
      $('mlyr-cur').textContent = 'Memuat lirik sinkron...';
      $('lyr-title').textContent = tr.title;
      $('lyr-artist').textContent = tr.artist || '-';
    }

    var myPlay = ++playSeq;
    clearTimeout(playFallbackTimer);

    if (!forceLiveFull && decodedCache[tr.id]){
      var cached = decodedCache[tr.id];
      waBuf = cached.buf;
      waOffset = 0;
      engine = 'wa';
      loadedTrackId = tr.id;
      loadedIsFull = cached.full;
      setDlProgress(0, false);
      updateTimeLabels(0, getTotalTime());
      if (userTriggered) startWaAt(0);
      else { $('np-status').textContent = 'Siap diputar'; syncPlayUi(); }
      if (!cached.full && wsReady) triggerSilentStudioUpgrade(tr);
      return;
    }

    if (!forceLiveFull && rawFullCache[tr.id]){
      var rf = rawFullCache[tr.id];
      $('np-status').textContent = 'Menyiapkan Studio 192K...';
      setDlProgress(75, true);
      decodeAndLoadArrayBuffer(rf.ab, tr, true, Boolean(userTriggered), myPlay, rf.mime || 'audio/mpeg');
      return;
    }

    if (!forceLiveFull && hasEmbed(tr.id)){
      var emb = EMBED_AUDIO[tr.id];
      $('np-status').textContent = 'Menyiapkan audio...';
      setDlProgress(60, true);
      try {
        var ab = b64ToArrayBuffer(emb.b64);
        decodeAndLoadArrayBuffer(ab, tr, Boolean(emb.full), Boolean(userTriggered), myPlay, emb.mime || 'audio/mpeg');
        return;
      } catch(e){}
    }

    loadedTrackId = '';
    loadedIsFull = false;
    $('np-status').textContent = 'Menghubungkan Studio 192K...';
    setDlProgress(14, true);
    chunkState = { reqId: myPlay, track: tr, chunks: [], total: 0, mime: 'audio/mpeg', autoplay: Boolean(userTriggered) };

    if (wsReady && ws && ws.readyState === 1){
      ws.send(JSON.stringify({
        t: 'v2_play',
        reqId: myPlay,
        id: tr.id,
        title: tr.title,
        artist: tr.artist,
        url: tr.url || '',
        coverUrl: tr.coverUrl || '',
        durationMs: tr.durationMs || 180000
      }));
      playFallbackTimer = setTimeout(function(){
        if (chunkState && chunkState.reqId === myPlay && chunkState.total === 0){
          fetchAudioViaHttp(tr, myPlay, Boolean(userTriggered));
        }
      }, 4500);
    } else if (CFG.isCard){
      pendingWsPlay = { tr: tr, reqId: myPlay, userTriggered: Boolean(userTriggered) };
      connectWs();
      playFallbackTimer = setTimeout(function(){
        if (pendingWsPlay && pendingWsPlay.reqId === myPlay){
          pendingWsPlay = null;
          setDlProgress(0, false);
          $('np-status').textContent = 'Koneksi live belum siap';
          showToast('Menunggu koneksi server live...');
          syncPlayUi();
        }
      }, 5500);
    } else {
      fetchAudioViaHttp(tr, myPlay, Boolean(userTriggered));
    }
  }

  function playRelativeTrack(delta, userTriggered){
    if (!curList.length) return;
    var idx = activeTrack ? curList.findIndex(function(t){ return t.id === activeTrack.id; }) : -1;
    var nextIdx = (idx + delta + curList.length) % curList.length;
    playTrack(curList[nextIdx], userTriggered !== false, false);
  }

  // ---- PLAYLIST RENDERER (NO SEARCH BAR!) ----
  function renderPlaylist(){
    var box = $('pl-list'); if (!box) return;
    box.innerHTML = '';
    var list = curList.length ? curList : savedPlaylist;
    $('pl-count').textContent = savedPlaylist.length
      ? (savedPlaylist.length + ' lagu tersimpan')
      : (list.length ? (list.length + ' lagu aktif') : 'Belum ada lagu');
    updateSaveBtnUi();

    if (!list.length){
      box.innerHTML =
        '<div class="empty-pl">' +
          '<div class="empty-ic">' + NOTE_SVG + '</div>' +
          '<h4>Playlist Belum Ada</h4>' +
          '<p>Tambahkan lagu ke playlist agar muncul di sini dan bisa diputar kapan saja tanpa mencari ulang.</p>' +
          '<div class="cmd-box">' +
            '<div><b>.spotifyv2 &lt;judul&gt;</b> &mdash; Putar lagu langsung</div>' +
            '<div><b>.spotifyv2 addplaylist &lt;judul&gt;</b> &mdash; Simpan ke playlist</div>' +
          '</div>' +
        '</div>';
      return;
    }

    list.forEach(function(tr, idx){
      var isNow = activeTrack && activeTrack.id === tr.id;
      var isReady = Boolean(tr.ready || hasEmbed(tr.id) || decodedCache[tr.id]);
      var row = document.createElement('div');
      row.className = 'trk' + (isNow ? ' now' : '');

      var num = document.createElement('div');
      num.className = 'trk-num';
      num.textContent = String(idx + 1).padStart(2, '0');

      var art = document.createElement('div');
      art.className = 'trk-art'; art.id = 'th_' + tr.id;
      var imgSrc = tr.thumb || tr.coverUrl || '';
      art.innerHTML = (imgSrc ? '<img src="' + imgSrc + '" alt="">' : NOTE_SVG) + '<div class="trk-eq"><i></i><i></i><i></i></div>';

      var meta = document.createElement('div'); meta.className = 'trk-meta';
      var top = document.createElement('div'); top.className = 'trk-top';
      var ttl = document.createElement('div'); ttl.className = 'trk-t'; ttl.textContent = tr.title;
      top.appendChild(ttl);
      var badge = document.createElement('span');
      badge.className = isReady ? 'badge-ready' : 'badge-saved';
      badge.textContent = isReady ? 'READY' : (isTrackSaved(tr.id) ? 'SAVED' : 'LIVE');
      top.appendChild(badge);
      var sub = document.createElement('div'); sub.className = 'trk-a';
      sub.textContent = tr.artist + ' \u2022 ' + fmt((tr.durationMs || 0) / 1000);
      meta.appendChild(top); meta.appendChild(sub);

      var bLyr = document.createElement('button');
      bLyr.type = 'button'; bLyr.className = 'tbtn'; bLyr.title = 'Lihat Lirik';
      bLyr.innerHTML = LYR_ICO;
      bLyr.onclick = function(ev){
        ev.stopPropagation();
        if (EMBED_LYRICS && EMBED_LYRICS[tr.id]){
          applyLyrics(tr, EMBED_LYRICS[tr.id]);
          switchTab('lyr');
          return;
        }
        $('lyr-title').textContent = tr.title;
        $('lyr-artist').textContent = tr.artist;
        $('lyr-badge').textContent = 'MEMUAT...';
        $('lyr-box').innerHTML = '<div class="skel"></div><div class="skel"></div>';
        switchTab('lyr');
        if (wsReady && ws && ws.readyState === 1){
          ws.send(JSON.stringify({ t: 'v2_lyrics', trackId: tr.id, title: tr.title, artist: tr.artist, durationSec: Math.round((tr.durationMs || 0) / 1000) }));
${isCard ? `        } else {
          connectWs();
          applyLyrics(tr, null);
        }` : `        } else {
          fetch(API_BASE + '/v2/lyrics?key=' + encodeURIComponent(CFG.key) + '&id=' + encodeURIComponent(tr.id || '') + '&title=' + encodeURIComponent(tr.title) + '&artist=' + encodeURIComponent(tr.artist) + '&dur=' + Math.round((tr.durationMs || 0) / 1000))
            .then(function(r){ return r.json(); }).then(function(lyr){ applyLyrics(tr, lyr); }).catch(function(){ applyLyrics(tr, null); });
        }`}
      };

      row.appendChild(num); row.appendChild(art); row.appendChild(meta); row.appendChild(bLyr);

      if (isTrackSaved(tr.id)){
        var bDel = document.createElement('button');
        bDel.type = 'button'; bDel.className = 'tbtn'; bDel.title = 'Hapus dari Playlist';
        bDel.innerHTML = DEL_ICO;
        bDel.onclick = function(ev){
          ev.stopPropagation();
          removeFromPlaylistAction(tr);
        };
        row.appendChild(bDel);
      }

      row.onclick = function(){ playTrack(tr, true, false); };
      box.appendChild(row);
    });
  }

  function applyPlaylistUpdate(newList, msg){
    savedPlaylist = Array.isArray(newList) ? newList : [];
    var savedIds = {};
    savedPlaylist.forEach(function(x){ savedIds[x.id] = true; });
    if (CFG.mode === 'playlist' || !CFG.initQuery){
      curList = savedPlaylist.slice();
    } else {
      var seen = {};
      var merged = [];
      if (activeTrack){ merged.push(activeTrack); seen[activeTrack.id] = true; }
      savedPlaylist.forEach(function(x){ if (!seen[x.id]){ merged.push(x); seen[x.id] = true; } });
      curList = merged;
    }
    curList.forEach(function(x){ x.inPlaylist = Boolean(savedIds[x.id]); });
    renderPlaylist();
    if (msg) showToast(msg);
  }

  function addToPlaylistAction(tr){
    if (!tr) return;
    if (wsReady && ws && ws.readyState === 1){
      ws.send(JSON.stringify({ t: 'v2_pl_add', id: tr.id, title: tr.title, artist: tr.artist, album: tr.album, year: tr.year, durationMs: tr.durationMs, url: tr.url, coverUrl: tr.coverUrl }));
      showToast('Menyimpan "' + tr.title + '" ke playlist...');
      return;
    }
${isCard ? `    connectWs();
    showToast('Ketik .spotifyv2 addplaylist ' + tr.title);` : `    fetch(API_BASE + '/v2/playlist/add?key=' + encodeURIComponent(CFG.key), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(tr)
    })
      .then(function(r){ return r.json(); })
      .then(function(d){
        if (d && d.ok) applyPlaylistUpdate(d.list || d.playlist, d.duplicate ? 'Sudah ada di playlist' : 'Ditambahkan ke playlist');
        else showToast('Ketik .spotifyv2 addplaylist ' + tr.title);
      })
      .catch(function(){ showToast('Ketik .spotifyv2 addplaylist ' + tr.title); });`}
  }

  function removeFromPlaylistAction(tr){
    if (!tr) return;
    if (wsReady && ws && ws.readyState === 1){
      ws.send(JSON.stringify({ t: 'v2_pl_del', id: tr.id }));
      return;
    }
${isCard ? `    connectWs();
    showToast('Ketik .spotifyv2 delplaylist ' + tr.title);` : `    fetch(API_BASE + '/v2/playlist/del?key=' + encodeURIComponent(CFG.key), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: tr.id })
    })
      .then(function(r){ return r.json(); })
      .then(function(d){
        if (d && d.ok) applyPlaylistUpdate(d.list || d.playlist, 'Dihapus: ' + tr.title);
        else showToast('Ketik .spotifyv2 delplaylist ' + tr.title);
      })
      .catch(function(){ showToast('Ketik .spotifyv2 delplaylist ' + tr.title); });`}
  }

  $('btn-save-pl').onclick = function(){
    if (!activeTrack) return;
    if (isTrackSaved(activeTrack.id)) removeFromPlaylistAction(activeTrack);
    else addToPlaylistAction(activeTrack);
  };

  $('btn-shuf-pl').onclick = function(){
    if (!curList.length) return;
    for (var i = curList.length - 1; i > 0; i--){
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = curList[i]; curList[i] = curList[j]; curList[j] = tmp;
    }
    renderPlaylist();
    playTrack(curList[0], true, false);
  };

  // ---- LIVE WEBSOCKET UPGRADE ----
  function connectWs(){
    if (ws && (ws.readyState === 0 || ws.readyState === 1)) return;
    try { ws = new WebSocket(WS_URL); } catch(e){ setConnUi(hasEmbed(activeTrack && activeTrack.id) ? 'INSTANT' : 'READY', 'ready'); return; }

    ws.onopen = function(){
      ws.send(JSON.stringify({ t: 'v2_auth', key: CFG.key }));
    };
    ws.onmessage = function(ev){
      var d; try { d = JSON.parse(ev.data); } catch(e){ return; }
      if (d.t === 'v2_ready'){
        wsReady = true; wsRetries = 0;
        setConnUi('LIVE 192K', 'live');
        syncPlayUi();
        clearInterval(pingTimer);
        pingTimer = setInterval(function(){
          if (document.hidden) return;
          if (ws && ws.readyState === 1) try { ws.send(JSON.stringify({ t: 'v2_ping', ts: Date.now() })); } catch(e){}
        }, 25000);
        if (pendingWsPlay && pendingWsPlay.reqId === playSeq){
          var pwp = pendingWsPlay; pendingWsPlay = null;
          if (chunkState && chunkState.reqId === pwp.reqId){
            ws.send(JSON.stringify({
              t: 'v2_play',
              reqId: pwp.reqId,
              id: pwp.tr.id,
              title: pwp.tr.title,
              artist: pwp.tr.artist,
              url: pwp.tr.url || '',
              coverUrl: pwp.tr.coverUrl || '',
              durationMs: pwp.tr.durationMs || 180000
            }));
          }
        } else if (activeTrack && !loadedIsFull && !(decodedCache[activeTrack.id] && decodedCache[activeTrack.id].full)){
          triggerSilentStudioUpgrade(activeTrack);
        }
        return;
      }
      if (d.t === 'v2_expired'){
        wsReady = false;
        setConnUi('OFFLINE', 'ready');
        return;
      }
      if (d.t === 'v2_playlist'){
        if (d.ok) applyPlaylistUpdate(d.list, d.action === 'add' ? (d.duplicate ? 'Sudah ada di playlist' : 'Ditambahkan ke playlist') : (d.action === 'del' ? 'Dihapus dari playlist' : ''));
        else if (d.error) showToast(d.error);
        return;
      }
      if (d.t === 'v2_lyrics'){
        var targetTr = (activeTrack && activeTrack.id === d.trackId) ? activeTrack : (curList.find(function(x){ return x.id === d.trackId; }) || { id: d.trackId, title: d.title, artist: d.artist });
        applyLyrics(targetTr, d);
        return;
      }
      if (d.t === 'v2_cover' && activeTrack && activeTrack.id === d.trackId){
        if (d.accent) setAccent(d.accent);
        if (d.cover) setCoverImages(d.cover);
        return;
      }
      if (d.t === 'v2_play_status'){
        if (chunkState && d.reqId === chunkState.reqId){
          clearTimeout(playFallbackTimer);
          $('np-status').textContent = d.m || 'Menyiapkan audio...';
          setDlProgress(22, true);
        }
        return;
      }
      if (d.t === 'v2_meta'){
        var st = (chunkState && d.reqId === chunkState.reqId) ? chunkState : ((upgradeState && d.reqId === upgradeState.reqId) ? upgradeState : null);
        if (!st) return;
        var isUpg = st === upgradeState;
        if (!isUpg) clearTimeout(playFallbackTimer);
        st.total = d.totalChunks || 1;
        st.mime = d.mime || 'audio/mpeg';
        st.chunks = new Array(st.total);
        if (!isUpg){
          $('np-status').textContent = 'Mengunduh 192K 0%...';
          setDlProgress(30, true);
        }
        return;
      }
      if (d.t === 'v2_chunk'){
        var st = (chunkState && d.reqId === chunkState.reqId) ? chunkState : ((upgradeState && d.reqId === upgradeState.reqId) ? upgradeState : null);
        if (!st) return;
        st.chunks[d.i] = d.data;
        if (st === chunkState){
          var doneCount = 0;
          for (var c = 0; c < st.chunks.length; c++) if (st.chunks[c]) doneCount++;
          var pct = Math.round((doneCount / Math.max(1, st.total)) * 100);
          $('np-status').textContent = 'Mengunduh 192K ' + pct + '%';
          setDlProgress(30 + Math.round(pct * 0.66), true);
        }
        return;
      }
      if (d.t === 'v2_done'){
        if (upgradeState && d.reqId === upgradeState.reqId){
          var ust = upgradeState; upgradeState = null;
          try {
            var uAb = b64ToArrayBuffer(ust.chunks.join(''));
            rawFullCache[ust.track.id] = { ab: uAb, mime: ust.mime || 'audio/mpeg' };
            var uCtx = ensureAudioCtx();
            if (uCtx){
              var uCopy = uAb.slice(0);
              var onUpgOk = function(audioBuf){ swapToStudioBuffer(audioBuf, ust.track); };
              var mp = uCtx.decodeAudioData(uCopy, onUpgOk, function(){});
              if (mp && typeof mp.then === 'function') mp.then(onUpgOk).catch(function(){});
            }
          } catch(e){}
          return;
        }
        if (chunkState && d.reqId === chunkState.reqId){
          chunkState.done = true;
          try {
            var fullB64 = chunkState.chunks.join('');
            var ab = b64ToArrayBuffer(fullB64);
            decodeAndLoadArrayBuffer(ab, chunkState.track, true, chunkState.autoplay, chunkState.reqId, chunkState.mime || 'audio/mpeg');
          } catch(e){
            fetchAudioViaHttp(chunkState.track, chunkState.reqId, chunkState.autoplay);
          }
        }
        return;
      }
      if (d.t === 'v2_play_err'){
        if (upgradeState && d.reqId === upgradeState.reqId){ upgradeState = null; return; }
        if (chunkState && d.reqId === chunkState.reqId){
          clearTimeout(playFallbackTimer);
          setDlProgress(0, false);
          $('np-status').textContent = d.m || 'Gagal memuat audio';
          syncPlayUi();
        }
        return;
      }
    };
    ws.onerror = function(){ try { ws.close(); } catch(e){} };
    ws.onclose = function(){
      wsReady = false;
      upgradeState = null;
      clearInterval(pingTimer);
      if (chunkState && chunkState.reqId === playSeq && !chunkState.done && loadedTrackId !== chunkState.track.id){
        var st = chunkState; chunkState = null;
        fetchAudioViaHttp(st.track, st.reqId, st.autoplay);
      }
      wsRetries++;
      setConnUi(Object.keys(EMBED_AUDIO).length ? 'INSTANT' : 'READY', 'ready');
      syncPlayUi();
      if (wsRetries <= 3){
        clearTimeout(wsTimer);
        wsTimer = setTimeout(connectWs, Math.min(6000, wsRetries * 1800));
      }
    };
  }

  // ---- CONTROLS & INTERACTIONS ----
  $('btn-pp').onclick = togglePlay;
  $('art-card').onclick = togglePlay;
  $('lyr-mini-pp').onclick = function(ev){ ev.stopPropagation(); togglePlay(); };
  $('mb-pp').onclick = function(ev){ ev.stopPropagation(); togglePlay(); };
  $('btn-upg').onclick = function(){ if (activeTrack) playTrack(activeTrack, true, true); };
  $('btn-prev').onclick = function(){ playRelativeTrack(-1, true); };
  $('btn-next').onclick = function(){ playRelativeTrack(1, true); };
  $('btn-rw').onclick = function(){ ensureAudioCtx(); seekTo(getCurTime() - 10); };
  $('btn-ff').onclick = function(){ ensureAudioCtx(); seekTo(getCurTime() + 10); };
  $('seek').oninput = function(){
    ensureAudioCtx();
    var pct = parseFloat(this.value) || 0;
    this.style.setProperty('--pct', pct + '%');
    var d = getTotalTime();
    if (d > 0) seekTo((pct / 100) * d);
  };
  $('fx-bass').onclick = function(){ ensureAudioCtx(); fxState.bass = !fxState.bass; this.className = 'fx-btn' + (fxState.bass ? ' on' : ''); applyFx(); };
  $('fx-vocal').onclick = function(){ ensureAudioCtx(); fxState.vocal = !fxState.vocal; this.className = 'fx-btn' + (fxState.vocal ? ' on' : ''); applyFx(); };
  $('fx-8d').onclick = function(){ ensureAudioCtx(); fxState.s8d = !fxState.s8d; this.className = 'fx-btn' + (fxState.s8d ? ' on' : ''); applyFx(); };
  $('fx-loop').onclick = function(){
    loopOn = !loopOn;
    if (waSrc) waSrc.loop = loopOn;
    aud.loop = loopOn;
    this.className = 'fx-btn' + (loopOn ? ' on' : '');
  };
  $('fx-spd').onclick = function(){
    spdIdx = (spdIdx + 1) % speeds.length;
    var r = speeds[spdIdx];
    this.textContent = 'Speed ' + r + 'x';
    this.className = 'fx-btn' + (r !== 1 ? ' on' : '');
    if (engine === 'wa' && waPlaying) startWaAt(getCurTime());
    else aud.playbackRate = r;
  };
  function syncVolUi(){
    var v = muted ? 0 : vol;
    aud.volume = v;
    if (gainNode) gainNode.gain.value = v;
    var p = Math.round(v * 100);
    $('vol').value = p;
    $('vol').style.setProperty('--vp', p + '%');
  }
  $('vol').oninput = function(){ vol = (parseInt(this.value, 10) || 0) / 100; muted = false; syncVolUi(); };
  $('vol-ic').onclick = function(){ muted = !muted; syncVolUi(); };
  $('vol-max').onclick = function(){ muted = false; vol = 1; syncVolUi(); };
  syncVolUi();

  // ---- 3D PARALLAX IPHONE GLASS TILT ----
  var shell = $('shell'), card3d = $('card-3d'), glint = $('glint');
  shell.addEventListener('pointermove', function(e){
    var r = shell.getBoundingClientRect();
    var nx = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 2;
    var ny = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 2;
    card3d.className = 'card-3d';
    card3d.style.transform = 'rotateY(' + (nx * 6.5).toFixed(2) + 'deg) rotateX(' + (-ny * 5.5).toFixed(2) + 'deg)';
    if (glint){
      glint.style.setProperty('--gx', (50 + nx * 36).toFixed(1) + '%');
      glint.style.setProperty('--gy', (30 + ny * 32).toFixed(1) + '%');
    }
  });
  function resetTilt(){
    card3d.style.transform = '';
    card3d.className = 'card-3d';
  }
  shell.addEventListener('pointerleave', resetTilt);
  shell.addEventListener('pointerup', resetTilt);
  shell.addEventListener('pointercancel', resetTilt);

  // ---- BATTERY-GATED WAVEFORM & LIVE LYRICS LOOP (WA / WA BUSINESS SAFE) ----
  var eqBars = $('ios-eq') ? $('ios-eq').querySelectorAll('i') : [];
  var eqSmooth = [0.35, 0.55, 0.85, 0.72, 0.48, 0.32];

  function renderFrameOnce(now){
    var p = getCurTime();
    var d = getTotalTime();
    if (d > 0 && loadedTrackId){
      var pct = Math.min(100, Math.max(0, (p / d) * 100));
      $('seek').value = pct; $('seek').style.setProperty('--pct', pct.toFixed(2) + '%');
      updateTimeLabels(p, d);
    }
    syncLyrics(p, false);
    var playing = isPlayingNow();
    if (playing && fxState.s8d && panner && actx) panner.pan.value = Math.sin(actx.currentTime * 0.85) * 0.88;

    if (eqBars.length){
      var hasFft = false;
      if (playing && analyser && freqData){
        try {
          analyser.getByteFrequencyData(freqData);
          var sum = 0; for (var k = 0; k < 12; k++) sum += freqData[k];
          if (sum > 12) hasFft = true;
        } catch(e){}
      }
      var t = (now || 0) * 0.0065;
      var restShape = [0.32, 0.52, 0.82, 0.68, 0.44, 0.28];
      for (var i = 0; i < eqBars.length; i++){
        var tgt = playing
          ? (hasFft
              ? Math.max(0.24, Math.min(1, (freqData[i * 2 + 1] || 0) / 220))
              : (0.28 + 0.68 * Math.abs(Math.sin(t + i * 0.75) * Math.cos(t * 0.65 - i * 0.4))))
          : restShape[i];
        eqSmooth[i] += (tgt - eqSmooth[i]) * (playing ? 0.28 : 1);
        eqBars[i].style.transform = 'scaleY(' + eqSmooth[i].toFixed(3) + ')';
      }
    }
  }

  function tick(now){
    if (document.hidden){ rafId = 0; return; }
    renderFrameOnce(now);
    if (isPlayingNow()){
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = 0;
    }
  }
  function ensureLoop(){
    if (document.hidden || rafId) return;
    if (isPlayingNow()) rafId = requestAnimationFrame(tick);
  }
  document.addEventListener('visibilitychange', function(){
    if (document.hidden){
      if (rafId){ cancelAnimationFrame(rafId); rafId = 0; }
    } else {
      renderFrameOnce(performance.now());
      ensureLoop();
    }
  });
  window.addEventListener('resize', scheduleHeightReport);

  // ---- BOOTSTRAP ----
  if (activeTrack){
    updatePlayerMeta(activeTrack, CFG.activeHdCover || '');
    if (CFG.initLyrics) applyLyrics(activeTrack, CFG.initLyrics);
    else if (EMBED_LYRICS && EMBED_LYRICS[activeTrack.id]) applyLyrics(activeTrack, EMBED_LYRICS[activeTrack.id]);
    if (hasEmbed(activeTrack.id)){
      $('np-status').textContent = EMBED_AUDIO[activeTrack.id].full ? 'Audio Studio Siap' : 'Instant HD Siap';
      setConnUi('INSTANT', 'ready');
    }
  } else {
    setCoverImages('');
  }
  renderPlaylist();
  syncPlayUi();
  switchTab(CFG.startTab || (activeTrack ? 'np' : 'pl'));
  if (CFG.toastMsg) showToast(CFG.toastMsg);
  renderFrameOnce(0);
  scheduleHeightReport();
  connectWs();
})();
</script>`;

    return { accent, bodyMarkup };
}

function buildAirichCardHtml({
    publicBaseUrl = 'https://api-diezy.clutch.ai.id',
    botName = 'Reze AI',
    userName = 'Listener',
    sessionKey = '',
    pack = null,
    startTab = 'pl'
} = {}) {
    const resolvedTab = pack?.startTab || startTab || 'pl';
    const { accent, bodyMarkup } = buildStudioBodyAndScript({
        publicBaseUrl,
        botName,
        userName,
        sessionKey,
        pack,
        startTab: resolvedTab,
        isCard: true
    });
    return `<style>\n${LUXURY_IOS_3D_CSS}\n:root{--rgb:${accent};--acc:rgb(var(--rgb))}\n</style>${bodyMarkup}`;
}

function buildLiveWebAppHtml({
    publicBaseUrl = 'https://api-diezy.clutch.ai.id',
    sessionKey = '',
    initQuery = '',
    userName = 'Listener',
    botName = 'Reze AI',
    pack = null
} = {}) {
    const resolvedTab = pack?.startTab || (initQuery ? 'np' : 'pl');
    const { accent, bodyMarkup } = buildStudioBodyAndScript({
        publicBaseUrl,
        botName,
        userName,
        sessionKey,
        pack,
        startTab: resolvedTab,
        isCard: false
    });
    return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">
<meta name="theme-color" content="#101016">
<title>Spotify V2 — ${escHtml(botName)}</title>
<style>
${LUXURY_IOS_3D_CSS}
:root{--rgb:${accent};--acc:rgb(var(--rgb))}
html,body{min-height:100vh;background:radial-gradient(circle at 50% 18%,rgba(${accent},.25),#0d0c12 68%);display:flex;align-items:flex-start;justify-content:center;padding:12px 0 32px}
</style>
</head>
<body>${bodyMarkup}</body>
</html>`;
}

const _exports = {
    escHtml,
    safeJson,
    LUXURY_IOS_3D_CSS,
    LUXURY_SPOTIFY_3D_CSS: LUXURY_IOS_3D_CSS,
    buildAirichCardHtml,
    buildLiveWebAppHtml
};

export default _exports
export { _exports as 'module.exports' }
