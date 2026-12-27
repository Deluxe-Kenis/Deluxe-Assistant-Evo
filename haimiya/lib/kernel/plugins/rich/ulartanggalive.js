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
    "cards/ulartangga": (module, exports, require) => {
const { BASE_CSS, safeJson } = require("../htmlcard");
const BODY = String.raw`<style>
__BASECSS__
.bd{display:grid;grid-template-columns:repeat(10,1fr);gap:1px;background:var(--line);border:1px solid var(--line);border-radius:8px;overflow:hidden}
.c{aspect-ratio:1;background:var(--card);position:relative;font-size:8px;color:var(--soft);padding:1px 2px;display:flex;flex-wrap:wrap;align-content:flex-end;justify-content:center;overflow:hidden}
.c:nth-child(odd){background:var(--card2)}
.c .n{position:absolute;top:1px;left:2px;font-size:8px}
.c.L{background:#14391f}.c.S{background:#40191c}
.c .a{position:absolute;top:1px;right:2px;font-size:8px;font-weight:800}
.c.L .a{color:#4ade80}.c.S .a{color:#f87171}
.tk{width:9px;height:9px;border-radius:50%;border:1px solid #fff;margin:1px;z-index:2}
.pills{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}
.pill{background:var(--card);border:1px solid var(--line);border-radius:20px;padding:4px 10px;font-size:11px;font-weight:800;display:flex;gap:5px;align-items:center}
.pill.t{border-color:var(--acc)}
.dice{font-size:30px;width:54px;height:54px;border-radius:12px;background:#f5f5f7;color:#111;display:flex;align-items:center;justify-content:center;font-weight:900;flex:none}
.msg{font-size:12.5px;font-weight:700;min-height:34px;margin:6px 0}
</style>
<div class="stage"><div class="app">
<div class="top"><div class="logo">🐍</div><div class="meta"><div class="title">Ular Tangga Live</div><div class="sub" id="who"></div></div></div>
<div class="chips" id="lv"><button class="chip on" data-n="2">vs 1 Bot</button><button class="chip" data-n="3">vs 2 Bot</button><button class="chip" data-n="4">vs 3 Bot</button></div>
<div class="bd" id="bd"></div>
<div class="pills" id="pl"></div>
<div class="row"><div class="dice" id="dc">🎲</div><button class="btn" id="rl" style="flex:1">Lempar Dadu</button></div>
<div class="msg" id="msg"></div>
<div class="muted">Dadu 6 = main lagi · 🟢 tangga naik · 🔴 ular turun · lewat 100 = mantul balik</div>
</div></div>
<script>
(function(){
var CFG=__CFG__;
var $=function(i){return document.getElementById(i)};
$('who').textContent='Pemain: '+CFG.nama;
//<engine>
var JUMP={1:38,4:14,9:31,21:42,28:84,36:44,51:67,71:91,80:100,16:6,47:26,49:11,56:53,62:19,64:60,87:24,93:73,95:75,98:78};
function cellXY(n){var rb=Math.floor((n-1)/10),c=(n-1)%10;if(rb%2===1)c=9-c;return {x:c,y:9-rb}}
function step(pos,r){var p=pos+r;if(p>100)p=100-(p-100);return p}
//</engine>
var COLS=['#ef4444','#3b82f6','#22c55e','#f59e0b'],NAMES=['Kamu','Bot A','Bot B','Bot C'];
var N=2,pos,turn,six,over,busy;
function build(){
 var bd=$('bd');bd.innerHTML='';var cells=[];
 for(var y=0;y<10;y++)for(var x=0;x<10;x++){var e=document.createElement('div');e.className='c';bd.appendChild(e);cells.push(e)}
 for(var n=1;n<=100;n++){var q=cellXY(n),e2=cells[q.y*10+q.x];e2.innerHTML='<span class="n">'+n+'</span>';e2.id='c'+n;
  if(JUMP[n]){var up=JUMP[n]>n;e2.className+=up?' L':' S';e2.innerHTML+='<span class="a">'+(up?'🪜':'🐍')+JUMP[n]+'</span>'}}
}
function tokens(){
 for(var n=1;n<=100;n++){var e=$('c'+n);var old=e.querySelectorAll('.tk');for(var k=0;k<old.length;k++)e.removeChild(old[k])}
 for(var p=0;p<N;p++){if(pos[p]>=1){var t=document.createElement('i');t.className='tk';t.style.background=COLS[p];$('c'+pos[p]).appendChild(t)}}
 var pl=$('pl');pl.innerHTML='';
 for(var p2=0;p2<N;p2++){var d=document.createElement('div');d.className='pill'+(turn===p2&&!over?' t':'');d.innerHTML='<i class="tk" style="background:'+COLS[p2]+'"></i>'+NAMES[p2]+' · '+(pos[p2]||'start');pl.appendChild(d)}
}
function say(t){$('msg').textContent=t}
function newGame(){pos=[];for(var i=0;i<N;i++)pos.push(0);turn=0;six=0;over=false;busy=false;$('dc').textContent='🎲';say('Giliranmu — lempar dadu!');$('rl').disabled=false;tokens()}
function roll(){
 if(over||busy)return;busy=true;$('rl').disabled=true;
 var r=1+Math.floor(Math.random()*6),p=turn;$('dc').textContent=r;
 var path=[],cur=pos[p];
 for(var k=0;k<r;k++){cur=cur+1;if(cur>100)cur=100-(cur-100);path.push(cur)}
 var i=0;
 (function walk(){
  if(i<path.length){pos[p]=path[i++];tokens();setTimeout(walk,170);return}
  var msg=NAMES[p]+' dapat '+r;
  if(JUMP[pos[p]]){var to=JUMP[pos[p]];msg+=to>pos[p]?' — 🪜 naik ke '+to:' — 🐍 turun ke '+to;pos[p]=to}
  if(pos[p]===100){over=true;tokens();say(p===0?'🎉 Kamu menang!':'😵 '+NAMES[p]+' menang');busy=false;$('rl').disabled=true;return}
  var extra=r===6&&six<2;
  if(r===6)six++;else six=0;
  if(extra){msg+=' · dadu 6, main lagi!'}else{turn=(turn+1)%N;six=0}
  say(msg);tokens();busy=false;
  if(turn!==0){busy=true;setTimeout(function(){busy=false;roll()},900)}else $('rl').disabled=false;
 })();
}
$('rl').onclick=function(){if(turn===0)roll()};
$('lv').onclick=function(e){var n=e.target.dataset&&e.target.dataset.n;if(!n)return;N=+n;[].forEach.call($('lv').children,function(x){x.classList.toggle('on',x===e.target)});newGame()};
build();newGame();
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
// KARTU LIVE: Ular Tangga Live — Ular tangga lawan 1-3 bot: tangga naik, ular turun, dadu 6 main lagi
const { buildHtml } = require('../../lib/cards/ulartangga')
const { sendHtmlCard } = require('../../lib/htmlcard')

module.exports = {
  name: 'ulartanggalive',
  alias: [],
  category: 'rich',
  desc: "Ular tangga lawan 1-3 bot: tangga naik, ular turun, dadu 6 main lagi",
  run: async ({ sock, m, pushname }) => {
    const html = buildHtml({ playerName: pushname || String(m.sender).split('@')[0] })
    await sendHtmlCard(sock, m, html, 'Ular Tangga Live', '🐍')
  },
}
    }

dioRegister("rich/ulartanggalive", feature, libs)

let handler = (m, ctx) => dioRun("rich/ulartanggalive", m, ctx)

handler.command = ['ulartanggalive']
handler.help = ['ulartanggalive']
handler.tags = ['rich']

const __plugin = handler

// satu command = nama file; command lama dibuang (alias)
export default oneCommand(__plugin, 'ulartanggalive', { subs: false })
