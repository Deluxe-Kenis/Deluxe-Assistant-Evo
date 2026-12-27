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
    "cards/uno": (module, exports, require) => {
const { BASE_CSS, safeJson } = require("../htmlcard");
const BODY = String.raw`<style>
__BASECSS__
.row2{display:flex;gap:8px;justify-content:space-between;margin-bottom:8px}
.bot{flex:1;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:7px 9px;font-size:12px;text-align:center}
.bot.t{border-color:var(--acc);box-shadow:0 0 0 1px var(--acc)}.bot b{display:block;font-size:18px}
.mid{display:flex;align-items:center;justify-content:center;gap:14px;margin:10px 0}
.uc{width:46px;height:66px;border-radius:9px;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:19px;color:#fff;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.45);flex:none;user-select:none}
.cR{background:#e53935}.cY{background:#fdd835;color:#222}.cG{background:#43a047}.cB{background:#1e88e5}.cW{background:conic-gradient(#e53935,#fdd835,#43a047,#1e88e5,#e53935);text-shadow:0 1px 3px #000}
.uc.dk{background:#222;border-color:#555;font-size:12px;cursor:pointer}
.uc.pl{transform:translateY(-6px);cursor:pointer}.uc.no{opacity:.45}
.hand{display:flex;gap:5px;flex-wrap:wrap;justify-content:center;margin:8px 0}
.hand .uc{width:40px;height:58px;font-size:16px}
.msg{text-align:center;font-size:12.5px;min-height:34px;font-weight:700;margin:4px 0}
.cur{width:16px;height:16px;border-radius:50%;display:inline-block;border:2px solid #fff;vertical-align:middle}
.cc{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:8px 0}
.cc button{height:38px;border-radius:10px;border:2px solid #fff;font-weight:800;cursor:pointer;color:#fff}
.pill{background:var(--card);border:1px solid var(--line);border-radius:20px;padding:5px 11px;font-size:12px;font-weight:800}.pill b{color:var(--acc)}
</style>
<div class="stage"><div class="app">
<div class="top"><div class="logo">🃏</div><div class="meta"><div class="title">UNO Live</div><div class="sub" id="who"></div></div><span class="pill">Menang <b id="wn">0</b></span></div>
<div class="row2" id="bots"></div>
<div class="mid"><div class="uc dk" id="dk">TARIK</div><div class="uc" id="tp">?</div><div style="font-size:12px;color:var(--soft);text-align:center">Warna<br><span class="cur" id="cl"></span><br><span id="dr">↻</span></div></div>
<div class="msg" id="msg"></div>
<div class="cc hide" id="cc"></div>
<div class="hand" id="hd"></div>
<div class="row" style="margin-top:6px"><button class="btn alt hide" id="ps" style="flex:1">Lewati</button><button class="btn alt" id="nw" style="flex:1">⟳ Main Lagi</button></div>
</div></div>
<script>
(function(){
var CFG=__CFG__;
var $=function(i){return document.getElementById(i)};
$('who').textContent='Pemain: '+CFG.nama;
var KEY='hm_uno';
function ld(){try{return parseInt(localStorage.getItem(KEY),10)||0}catch(e){return 0}}
function sv(){try{localStorage.setItem(KEY,String(wins))}catch(e){}}
//<engine>
var COL=['R','Y','G','B'];
function shuf(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t}return a}
// v: angka '0'-'9', S=skip, R=reverse, D=+2, W=wild, F=wild +4
function mkDeck(){var d=[];COL.forEach(function(c){d.push({c:c,v:'0'});for(var n=1;n<=9;n++){d.push({c:c,v:''+n});d.push({c:c,v:''+n})}['S','R','D'].forEach(function(a){d.push({c:c,v:a});d.push({c:c,v:a})})});for(var i=0;i<4;i++){d.push({c:'W',v:'W'});d.push({c:'W',v:'F'})}return shuf(d)}
function can(card,top,col){return card.c==='W'||card.c===col||card.v===top.v}
function bestColor(hand){var n={R:0,Y:0,G:0,B:0};hand.forEach(function(c){if(c.c!=='W')n[c.c]++});var b='R',m=-1;COL.forEach(function(c){if(n[c]>m){m=n[c];b=c}});return b}
// pilih kartu bot: indeks kartu yang dimainkan atau -1
function botPick(hand,top,col,nextCount){
 var ok=[];hand.forEach(function(c,i){if(can(c,top,col))ok.push(i)});
 if(!ok.length)return -1;
 var norm=ok.filter(function(i){return hand[i].c!=='W'});
 var pool=norm.length?norm:ok;
 var act=pool.filter(function(i){return 'SRD'.indexOf(hand[i].v)>=0});
 if(act.length&&(nextCount<=2||Math.random()<.5))return act[0];
 var same=pool.filter(function(i){return hand[i].c===col});
 return (same.length?same:pool)[0];
}
//</engine>
var NAMES=['Kamu','Bot A','Bot B'],N=3;
var H,pile,disc,top,col,turn,dir,over,drew,wins=ld(),busy=false;
var SYM={S:'⊘',R:'⇄',D:'+2',W:'🌈',F:'+4'};
function lbl(c){return SYM[c.v]||c.v}
function nxt(i,k){return ((i+dir*(k||1))%N+N)%N}
function dr(pi,n){var out=[];for(var k=0;k<n;k++){if(!pile.length){var keep=disc.pop();pile=shuf(disc);disc=[keep]}if(pile.length){var c=pile.pop();H[pi].push(c);out.push(c)}}return out}
function start(){
 var d=mkDeck();H=[[],[],[]];for(var k=0;k<7;k++)for(var p=0;p<N;p++)H[p].push(d.pop());
 var f=d.pop();while(f.c==='W'||'SRD'.indexOf(f.v)>=0){d.unshift(f);f=d.pop()}
 pile=d;disc=[f];top=f;col=f.c;turn=0;dir=1;over=false;drew=false;busy=false;
 $('msg').textContent='Giliranmu! Mainkan kartu yang cocok atau tarik dari tumpukan.';$('cc').className='cc hide';
 render();
}
function render(){
 $('wn').textContent=wins;
 var b=$('bots');b.innerHTML='';
 for(var i=1;i<N;i++){var e=document.createElement('div');e.className='bot'+(turn===i&&!over?' t':'');e.innerHTML=NAMES[i]+'<b>'+H[i].length+'</b>kartu';b.appendChild(e)}
 var t=$('tp');t.className='uc c'+top.c;t.textContent=lbl(top);
 var cl=$('cl');cl.style.background={R:'#e53935',Y:'#fdd835',G:'#43a047',B:'#1e88e5'}[col];
 $('dr').textContent=dir>0?'↻':'↺';
 var hd=$('hd');hd.innerHTML='';
 var mine=turn===0&&!over&&!busy;
 H[0].forEach(function(c,i){
  var e=document.createElement('div');var ok=can(c,top,col);
  e.className='uc c'+c.c+(mine?(ok?' pl':' no'):'');e.textContent=lbl(c);
  if(mine&&ok)e.onclick=function(){humanPlay(i)};
  hd.appendChild(e);
 });
 $('ps').className='btn alt'+(mine&&drew?'':' hide');
 $('dk').style.opacity=mine&&!drew?1:.4;
}
function say(t){$('msg').textContent=t}
function playCard(pi,idx,color){
 var c=H[pi].splice(idx,1)[0];disc.push(c);top=c;col=c.c==='W'?color:c.c;
 var who=NAMES[pi],t=who+' main '+lbl(c)+(c.c==='W'?' → '+({R:'Merah',Y:'Kuning',G:'Hijau',B:'Biru'}[col]):'');
 if(!H[pi].length){over=true;if(pi===0){wins++;sv();say('🎉 Kamu menang! UNO!')}else say('😵 '+who+' menang. Coba lagi!');render();return}
 var skip=0;
 if(c.v==='R'){dir=-dir;t+=' · arah berbalik'}
 else if(c.v==='S'){skip=1;t+=' · '+NAMES[nxt(pi)]+' dilewati'}
 else if(c.v==='D'){var v=nxt(pi);dr(v,2);skip=1;t+=' · '+NAMES[v]+' ambil 2'}
 else if(c.v==='F'){var v2=nxt(pi);dr(v2,4);skip=1;t+=' · '+NAMES[v2]+' ambil 4'}
 turn=nxt(pi,1+skip);drew=false;
 say(t);after();
}
function after(){if(!over&&turn!==0){busy=true;render();setTimeout(botTurn,950)}else{busy=false;render()}}
function botTurn(){
 if(over)return;
 var pi=turn,hand=H[pi],i=botPick(hand,top,col,H[nxt(pi)].length);
 if(i<0){var got=dr(pi,1);var g=got[0];
  if(g&&can(g,top,col)){playCard(pi,hand.length-1,bestColor(hand.slice(0,-1).concat([g])));return}
  turn=nxt(pi);say(NAMES[pi]+' tarik 1 kartu & lewati');after();return}
 playCard(pi,i,hand[i].c==='W'?bestColor(hand.filter(function(_,k){return k!==i})):null);
}
function humanPlay(i){
 if(turn!==0||over||busy)return;var c=H[0][i];if(!can(c,top,col))return;
 if(c.c==='W'){var cc=$('cc');cc.innerHTML='';cc.className='cc';
  [['R','Merah','#e53935'],['Y','Kuning','#fdd835'],['G','Hijau','#43a047'],['B','Biru','#1e88e5']].forEach(function(o){var b=document.createElement('button');b.textContent=o[1];b.style.background=o[2];if(o[0]==='Y')b.style.color='#222';b.onclick=function(){cc.className='cc hide';playCard(0,i,o[0])};cc.appendChild(b)});
  say('Pilih warna berikutnya');return}
 playCard(0,i,null);
}
$('dk').onclick=function(){
 if(turn!==0||over||busy||drew)return;
 var got=dr(0,1);drew=true;
 if(got[0]&&can(got[0],top,col)){say('Kamu tarik kartu yang bisa dimainkan. Mainkan atau lewati.');render()}
 else{say('Tarik 1 kartu, tidak ada yang cocok. Giliran lanjut.');turn=nxt(0);drew=false;after()}
};
$('ps').onclick=function(){if(turn!==0||!drew||over)return;drew=false;turn=nxt(0);say('Kamu melewati giliran');after()};
$('nw').onclick=start;
start();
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
// KARTU LIVE: UNO Live — UNO lawan 2 bot: skip, reverse, +2, wild, +4
const { buildHtml } = require('../../lib/cards/uno')
const { sendHtmlCard } = require('../../lib/htmlcard')

module.exports = {
  name: 'unolive',
  alias: [],
  category: 'rich',
  desc: "UNO lawan 2 bot: skip, reverse, +2, wild, +4",
  run: async ({ sock, m, pushname }) => {
    const html = buildHtml({ playerName: pushname || String(m.sender).split('@')[0] })
    await sendHtmlCard(sock, m, html, 'UNO Live', '🃏')
  },
}
    }

dioRegister("rich/unolive", feature, libs)

let handler = (m, ctx) => dioRun("rich/unolive", m, ctx)

handler.command = ['unolive']
handler.help = ['unolive']
handler.tags = ['rich']

const __plugin = handler

// satu command = nama file; command lama dibuang (alias)
export default oneCommand(__plugin, 'unolive', { subs: false })
