// cr: haimiya md saca
import { dioRun, dioRegister } from '../../lib/engine/plugins.js'
import { oneCommand } from '../../lib/engine/plugins.js'

// ───────── logika fitur (sebelumnya di lib/) ─────────
const libs = {
    "htmlcard": (module, exports, require) => {
// Pengirim kartu HTML (rich response) untuk Haimiya.
// Kartu statis: semua data ditanam di HTML, tanpa fetch (sandbox WA memblokir jaringan).
const DEFAULT_BOT_JID = "867051314767696@bot"
const KAPABILITAS = [34, 58, 29, 1, 67, 60, 55, 8]
const hex = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join("")
const randomResponseId = () => `${hex(8)}-${hex(4)}-4${hex(3)}-a${hex(3)}-${hex(12)}`

function buildRichHtmlPayload(html, title = "Card", opts = {}) {
  // opts.quoted = objek pesan (m) yang mau di-reply: kutipannya tampil di dalam kartu, seperti balasan biasa
  const q = require('./dquote').quoteOf(opts.quoted), qCtx = q && q.message ? { stanzaId: q.key.id, participant: q.key.participant || q.sender, remoteJid: q.chat, quotedMessage: q.message } : {}
  return {
    messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2, botMetadata: { capabilityMetadata: { capabilities: KAPABILITAS } } },
    botForwardedMessage: { message: { richResponseMessage: {
      messageType: 1,
      submessages: [{ messageType: 2, messageText: title }],
      unifiedResponse: { data: Buffer.from(JSON.stringify({
        response_id: randomResponseId(),
        sections: [{ view_model: { primitive: { __typename: "GenAIaeacdsnwHtmlPrimitive", payload: html, trusted_sources: [] }, __typename: "GenAISingleLayoutViewModel" } }],
      })).toString("base64") },
      contextInfo: { forwardingScore: 1, isForwarded: true, forwardedAiBotMessageInfo: { botJid: DEFAULT_BOT_JID }, forwardOrigin: 4, ...qCtx },
    } } },
  }
}

async function sendHtmlCard(sock, m, html, title, emoji = "✨", opts = {}) {
  try {
    await sock.relayMessage(m.chat, buildRichHtmlPayload(html, title, opts), {})
    try { await sock.sendMessage(m.chat, { react: { text: emoji, key: m.key } }) } catch {}
    return true
  } catch (err) {
    console.error(`[HTMLCARD:${title}] gagal kirim:`, err.message)
    await sock.sendMessage(m.chat, { text: "❌ Kartu gagal dikirim. Fitur ini butuh WhatsApp versi terbaru." }, { quoted: m })
    return false
  }
}

const safeJson = (obj) => JSON.stringify(obj).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026").replace(/\u2028|\u2029/g, "")
const escapeHtml = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]))

const BASE_CSS = String.raw`
:root{--bg:#070914;--card:#12162b;--card2:#1b2040;--ink:#fff;--soft:#98a2cc;--line:#2a3158;--acc:#8b5cf6;--acc2:#22d3ee;--warn:#f59e0b;--red:#ef4444;--blue:#38bdf8;--sys:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;}
*{margin:0;padding:0;box-sizing:border-box;-webkit-tap-highlight-color:transparent;}
html,body{background:transparent;color:var(--ink);font-family:var(--sys);min-height:100vh;overflow-x:hidden;-webkit-font-smoothing:antialiased;}
.stage{min-height:100vh;display:flex;align-items:flex-start;justify-content:center;padding:14px 10px;}
.app{width:100%;max-width:380px;border-radius:16px;overflow:hidden;position:relative;background:linear-gradient(160deg,#1c1446 0%,#0d1124 45%,var(--bg) 100%);box-shadow:0 18px 40px rgba(0,0,0,.55);padding:14px 12px 16px;}
.top{display:flex;align-items:center;gap:9px;margin-bottom:12px;}
.logo{width:30px;height:30px;border-radius:9px;background:var(--acc);flex:none;display:flex;align-items:center;justify-content:center;font-size:16px;}
.meta{min-width:0;flex:1;}
.title{font-size:14px;font-weight:800;}
.sub{font-size:10.5px;color:var(--soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px;}
.chips{display:flex;gap:6px;overflow-x:auto;padding-bottom:8px;margin-bottom:8px;scrollbar-width:none;}
.chips::-webkit-scrollbar{display:none;}
.chip{flex:none;border:1px solid var(--line);background:var(--card);color:var(--soft);border-radius:20px;padding:6px 12px;font-size:12px;font-weight:700;cursor:pointer;}
.chip.on{background:var(--acc);border-color:var(--acc);color:#ffffff;}
.btn{border:0;border-radius:10px;padding:10px 12px;font-size:13px;font-weight:800;cursor:pointer;background:var(--acc);color:#ffffff;}
.btn.alt{background:var(--card2);color:var(--ink);border:1px solid var(--line);}
.btn.red{background:var(--red);color:#fff;}
.inp{width:100%;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:10px 12px;color:var(--ink);font-size:14px;outline:none;font-family:var(--sys);}
.inp:focus{border-color:var(--acc);}
.box{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px 12px;}
.row{display:flex;gap:8px;align-items:center;}
.muted{color:var(--soft);font-size:11px;}
.hide{display:none!important;}
`;

module.exports = { buildRichHtmlPayload, sendHtmlCard, safeJson, escapeHtml, BASE_CSS }
    },
    "dquote": (module, exports, require) => {
// kutipan untuk kartu HTML: pakai pesan user apa adanya (header palsu bisnis tidak dipakai)
const quoteOf = (q) => { try { return q && q.key && q.message && q.chat ? q : null } catch { return null } }
module.exports = { quoteOf, apply: (o) => o, enabled: () => false }
    },
    "cards/blackjack": (module, exports, require) => {
const { BASE_CSS, safeJson } = require("../htmlcard");
const BODY = String.raw`<style>
__BASECSS__
.hand{display:flex;gap:6px;flex-wrap:wrap;min-height:64px;margin:6px 0 10px}
.cdr{width:42px;height:60px;border-radius:8px;background:#f5f5f7;color:#111;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:800;font-size:15px;line-height:1.15;box-shadow:0 2px 6px rgba(0,0,0,.4)}
.cdr.r{color:#d11}.cdr.bk{background:linear-gradient(135deg,#2a3350,#1d2540);color:#9db4ff;font-size:20px}
.lbl{font-size:12px;color:var(--soft);display:flex;justify-content:space-between}.lbl b{color:var(--ink)}
.msg{text-align:center;font-weight:800;min-height:22px;margin:4px 0 8px;font-size:13px}
.pill{background:var(--card);border:1px solid var(--line);border-radius:20px;padding:5px 11px;font-size:12px;font-weight:800}.pill b{color:var(--acc)}
.g{display:grid;gap:6px}.g4{grid-template-columns:repeat(4,1fr)}.g3{grid-template-columns:repeat(3,1fr)}
.chip{text-align:center}.btn[disabled]{opacity:.4}
</style>
<div class="stage"><div class="app">
<div class="top"><div class="logo">🃏</div><div class="meta"><div class="title">Blackjack Live</div><div class="sub" id="who"></div></div><span class="pill">🪙 <b id="bal">0</b></span></div>
<div class="lbl"><span>Bandar</span><b id="dv"></b></div><div class="hand" id="dh"></div>
<div class="lbl"><span>Kamu</span><b id="pv"></b></div><div class="hand" id="ph"></div>
<div class="msg" id="msg"></div>
<div class="g g4" id="bt"></div>
<div class="g g3" id="ac" style="margin-top:8px"></div>
<button class="btn" id="dl" style="width:100%;margin-top:8px">Bagikan Kartu</button>
<div class="muted" style="margin-top:8px;text-align:center">Blackjack bayar 3:2 · Bandar berhenti di 17 · Double 1x di 2 kartu pertama</div>
</div></div>
<script>
(function(){
var CFG=__CFG__;
var $=function(i){return document.getElementById(i)};
$('who').textContent='Pemain: '+CFG.nama;
var KEY='hm_bj';
function ld(){try{var v=parseInt(localStorage.getItem(KEY),10);return v>=0?v:1000}catch(e){return 1000}}
function sv(){try{localStorage.setItem(KEY,String(bal))}catch(e){}}
//<engine>
var SU=['♠','♥','♦','♣'],RK=['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
function mkDeck(){var d=[];for(var k=0;k<4;k++)for(var s=0;s<4;s++)for(var r=0;r<13;r++)d.push({r:r,s:s});for(var i=d.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=d[i];d[i]=d[j];d[j]=t}return d}
function val(h){var t=0,a=0;for(var i=0;i<h.length;i++){var r=h[i].r;if(r===0){a++;t+=11}else t+=Math.min(r+1,10)}while(t>21&&a>0){t-=10;a--}return t}
function isBJ(h){return h.length===2&&val(h)===21}
//</engine>
var bal=ld(),bet=50,wager=0,deck=mkDeck(),P=[],D=[],ph='bet';
function draw(){if(deck.length<20)deck=mkDeck();return deck.pop()}
function cardEl(c,hide){var e=document.createElement('div');if(hide){e.className='cdr bk';e.textContent='❔';return e}e.className='cdr'+(c.s===1||c.s===2?' r':'');e.innerHTML='<span>'+RK[c.r]+'</span><span>'+SU[c.s]+'</span>';return e}
function mkb(t,f,alt){var b=document.createElement('button');b.className='btn'+(alt?' alt':'');b.textContent=t;b.onclick=f;$('ac').appendChild(b);return b}
function render(){
 $('bal').textContent=bal;
 var dh=$('dh'),pH=$('ph');dh.innerHTML='';pH.innerHTML='';
 D.forEach(function(c,i){dh.appendChild(cardEl(c,ph==='play'&&i===1))});
 P.forEach(function(c){pH.appendChild(cardEl(c,false))});
 $('dv').textContent=D.length?String(ph==='play'?val([D[0]]):val(D)):'';
 $('pv').textContent=P.length?String(val(P)):'';
 var bt=$('bt');bt.innerHTML='';
 if(ph!=='play'&&bal>=10){[10,50,100,500].forEach(function(v){var b=document.createElement('button');b.className='chip'+(bet===v?' on':'');b.textContent=v;b.onclick=function(){bet=v;render()};bt.appendChild(b)})}
 var ac=$('ac');ac.innerHTML='';
 if(ph==='play'){mkb('Hit',hit);mkb('Stand',stand,true);var d=mkb('Double',dbl,true);d.disabled=!(P.length===2&&bal>=wager)}
 $('dl').style.display=ph==='play'?'none':'';
 $('dl').textContent=bal<10?'🪙 Reset 1000 Koin':'Bagikan Kartu ('+Math.min(bet,bal)+')';
}
function finish(){
 ph='end';var pv=val(P),msg,pay=0;
 if(isBJ(P)||isBJ(D)){
  if(isBJ(P)&&isBJ(D)){msg='🤝 Sama-sama Blackjack — seri';pay=wager}
  else if(isBJ(P)){msg='🎉 BLACKJACK! Bayar 3:2';pay=Math.floor(wager*2.5)}
  else{msg='😵 Bandar Blackjack';pay=0}
 }else if(pv>21){msg='💥 Bust! Kamu kalah'}
 else{
  while(val(D)<17)D.push(draw());
  var dv=val(D);
  if(dv>21){msg='🎉 Bandar bust! Kamu menang';pay=wager*2}
  else if(pv>dv){msg='🎉 Menang '+pv+' vs '+dv;pay=wager*2}
  else if(pv<dv){msg='😵 Kalah '+pv+' vs '+dv}
  else{msg='🤝 Seri '+pv;pay=wager}
 }
 bal+=pay;sv();var net=pay-wager;
 $('msg').textContent=msg+(net>0?' (+'+net+')':net<0?' ('+net+')':'');
 render();
}
function hit(){P.push(draw());if(val(P)>=21)finish();else render()}
function stand(){finish()}
function dbl(){if(bal<wager)return;bal-=wager;wager*=2;sv();P.push(draw());finish()}
$('dl').onclick=function(){
 if(bal<10){bal=1000;sv();ph='bet';P=[];D=[];$('msg').textContent='';render();return}
 if(bet>bal)bet=bal>=100?100:bal>=50?50:10;
 wager=bet;bal-=wager;sv();P=[draw(),draw()];D=[draw(),draw()];$('msg').textContent='';ph='play';
 if(isBJ(P)||isBJ(D))finish();else render();
};
render();
})();
</script>
`;
function buildHtml({ playerName = "Kamu" } = {}) {
  return BODY.replace("__BASECSS__", () => BASE_CSS).replace("__CFG__", () => safeJson({ nama: String(playerName) }));
}
module.exports = { buildHtml };
    }
}

const feature = (module, exports, require) => {
// KARTU LIVE: Blackjack Live — Blackjack lawan bandar bot: taruhan koin, double down, bayar 3:2
const { buildHtml } = require('../../lib/cards/blackjack')
const { sendHtmlCard } = require('../../lib/htmlcard')

module.exports = {
  name: 'blackjacklive',
  alias: [],
  category: 'rich',
  desc: "Blackjack lawan bandar bot: taruhan koin, double down, bayar 3:2",
  run: async ({ sock, m, pushname }) => {
    const html = buildHtml({ playerName: pushname || String(m.sender).split('@')[0] })
    await sendHtmlCard(sock, m, html, 'Blackjack Live', '🃏')
  },
}
    }

dioRegister("rich/blackjacklive", feature, libs)

let handler = (m, ctx) => dioRun("rich/blackjacklive", m, ctx)

handler.command = ['blackjacklive']
handler.help = ['blackjacklive']
handler.tags = ['rich']

const __plugin = handler

// satu command = nama file; command lama dibuang (alias)
export default oneCommand(__plugin, 'blackjacklive', { subs: false })
