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
    "cards/ludo": (module, exports, require) => {
const { BASE_CSS, safeJson } = require("../htmlcard");
const BODY = String.raw`<style>
__BASECSS__
.lb{display:grid;grid-template-columns:repeat(15,1fr);gap:1px;background:#0b0f1f;border:2px solid var(--line);border-radius:10px;overflow:hidden}
.k{aspect-ratio:1;position:relative;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;align-content:center;font-size:7px;color:#8b93b8}
.pc{display:block;width:76%;height:76%;border-radius:50%;border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.6);flex:none}
.pc.m{width:46%;height:46%;border-width:1px}
.pc.mv{animation:pul .6s infinite alternate;cursor:pointer;z-index:3}
@keyframes pul{from{transform:scale(1)}to{transform:scale(1.28)}}
.pls{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}
.pl{background:var(--card);border:1px solid var(--line);border-radius:20px;padding:4px 10px;font-size:11px;font-weight:800;display:flex;gap:5px;align-items:center}
.pl.t{border-color:#fff;box-shadow:0 0 0 1px #fff}.pl i{width:10px;height:10px;border-radius:50%;display:block}
.dice{font-size:30px;width:54px;height:54px;border-radius:12px;background:#f5f5f7;color:#111;display:flex;align-items:center;justify-content:center;font-weight:900;flex:none}
.msg{font-size:12.5px;font-weight:700;min-height:34px;margin:6px 0}
</style>
<div class="stage"><div class="app">
<div class="top"><div class="logo">🎲</div><div class="meta"><div class="title">Ludo Live</div><div class="sub" id="who"></div></div></div>
<div class="chips" id="lv"><button class="chip on" data-n="2">2 Pemain</button><button class="chip" data-n="4">4 Pemain</button></div>
<div class="lb" id="lb"></div>
<div class="pls" id="pls"></div>
<div class="row"><div class="dice" id="dc">🎲</div><button class="btn" id="rl" style="flex:1">Lempar Dadu</button></div>
<div class="msg" id="msg"></div>
<div class="muted">Angka 6 untuk keluar kandang · 6, makan lawan, atau sampai tujuan = main lagi · 3x angka 6 beruntun hangus · ★ petak aman</div>
</div></div>
<script>
(function(){
var CFG=__CFG__;
var $=function(i){return document.getElementById(i)};
$('who').textContent='Pemain: '+CFG.nama;
//<engine>
var RING=[[0,6],[1,6],[2,6],[3,6],[4,6],[5,6],[6,5],[6,4],[6,3],[6,2],[6,1],[6,0],[7,0],[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[9,6],[10,6],[11,6],[12,6],[13,6],[14,6],[14,7],[14,8],[13,8],[12,8],[11,8],[10,8],[9,8],[8,9],[8,10],[8,11],[8,12],[8,13],[8,14],[7,14],[6,14],[6,13],[6,12],[6,11],[6,10],[6,9],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8],[0,7]];
var ST=[1,14,27,40];
var SAFE={1:1,14:1,27:1,40:1,9:1,22:1,35:1,48:1};
var HC=[[[1,7],[2,7],[3,7],[4,7],[5,7]],[[7,1],[7,2],[7,3],[7,4],[7,5]],[[13,7],[12,7],[11,7],[10,7],[9,7]],[[7,13],[7,12],[7,11],[7,10],[7,9]]];
var YARD=[[[1,1],[3,1],[1,3],[3,3]],[[10,1],[12,1],[10,3],[12,3]],[[10,10],[12,10],[10,12],[12,12]],[[1,10],[3,10],[1,12],[3,12]]];
var CEN=[[6,7],[7,6],[8,7],[7,8]];
function absIdx(seat,p){return (ST[seat]+p)%52}
function xy(seat,p,i){if(p===-1)return YARD[seat][i];if(p<=50)return RING[absIdx(seat,p)];if(p<=55)return HC[seat][p-51];return CEN[seat]}
// P: 4 slot (null = tidak main); progres -1 kandang, 0..50 jalur, 51..55 lorong rumah, 56 sampai
function legal(P,seat,roll){var out=[];for(var i=0;i<4;i++){var p=P[seat][i];if(p===-1){if(roll===6)out.push(i)}else if(p<56&&p+roll<=56)out.push(i)}return out}
function victims(P,seat,np){var v=[];if(np>=0&&np<=50){var a=absIdx(seat,np);if(!SAFE[a]){for(var o=0;o<4;o++){if(o===seat||!P[o])continue;for(var j=0;j<4;j++){var q=P[o][j];if(q>=0&&q<=50&&absIdx(o,q)===a)v.push([o,j])}}}}return v}
function move(P,seat,i,roll){var p=P[seat][i],np=p===-1?0:p+roll;P[seat][i]=np;var v=victims(P,seat,np);v.forEach(function(x){P[x[0]][x[1]]=-1});return {cap:v.length,fin:np===56,np:np}}
function won(P,seat){return P[seat].every(function(p){return p===56})}
function pick(P,seat,roll){var L=legal(P,seat,roll),best=-1,bs=-1e9;
 L.forEach(function(i){var p=P[seat][i],np=p===-1?0:p+roll,s=Math.random()*3;
  if(np===56)s+=60;if(p===-1)s+=40;if(victims(P,seat,np).length)s+=80;if(np>=51&&np<=55)s+=25;
  if(np<=50&&SAFE[absIdx(seat,np)])s+=10;s+=np*0.3;
  if(p>=0&&p<=50&&!SAFE[absIdx(seat,p)])s+=4;
  if(s>bs){bs=s;best=i}});
 return best}
//</engine>
var COL=['#ef4444','#22c55e','#eab308','#3b82f6'],NM=['Merah','Hijau','Kuning','Biru'];
var S=[0,2],P,ti,sixes,extras,phase,cells=[],hint=[],busy=false;
function say(t){$('msg').textContent=t}
function build(){
 var lb=$('lb');lb.innerHTML='';cells=[];
 var rm={},hm={};RING.forEach(function(c,i){rm[c[0]+','+c[1]]=i});HC.forEach(function(h,s){h.forEach(function(c){hm[c[0]+','+c[1]]=s})});
 var ys={};YARD.forEach(function(y,s){y.forEach(function(c){ys[c[0]+','+c[1]]=s})});
 for(var y=0;y<15;y++)for(var x=0;x<15;x++){
  var e=document.createElement('div');e.className='k';var key=x+','+y,bg='#0f1428';
  if(x<6&&y<6)bg='rgba(239,68,68,.20)';else if(x>8&&y<6)bg='rgba(34,197,94,.20)';else if(x>8&&y>8)bg='rgba(234,179,8,.20)';else if(x<6&&y>8)bg='rgba(59,130,246,.20)';
  if(ys[key]!==undefined)bg='rgba(255,255,255,.12)';
  if(rm[key]!==undefined){bg='#2a3350';var ix=rm[key];if(SAFE[ix]){e.textContent='★'}var si=ST.indexOf(ix);if(si>=0)bg=COL[si]}
  if(hm[key]!==undefined)bg=COL[hm[key]];
  if(x>=6&&x<=8&&y>=6&&y<=8){bg='#10162e';if(key==='6,7')bg=COL[0];if(key==='7,6')bg=COL[1];if(key==='8,7')bg=COL[2];if(key==='7,8')bg=COL[3];if(key==='7,7'){bg='#fff';e.textContent='🏠'}}
  e.style.background=bg;lb.appendChild(e);cells.push(e);
 }
}
function render(){
 for(var k=0;k<cells.length;k++){var old=cells[k].querySelectorAll('.pc');for(var q=0;q<old.length;q++)cells[k].removeChild(old[q])}
 var count={};
 S.forEach(function(s){for(var i=0;i<4;i++){var c=xy(s,P[s][i],i),key=c[1]*15+c[0];(count[key]=count[key]||[]).push([s,i])}});
 Object.keys(count).forEach(function(key){
  var arr=count[key];arr.forEach(function(it){
   var d=document.createElement('i');d.className='pc'+(arr.length>1?' m':'');d.style.background=COL[it[0]];
   if(hint.indexOf(it[1])>=0&&phase==='pick'&&S[ti]===it[0]){d.className+=' mv';(function(ii){d.onclick=function(){humanMove(ii)}})(it[1])}
   cells[key].appendChild(d);
  });
 });
 var pls=$('pls');pls.innerHTML='';
 S.forEach(function(s,i){var d=document.createElement('div');d.className='pl'+(phase!=='over'&&ti===i?' t':'');var fin=P[s].filter(function(p){return p===56}).length;d.innerHTML='<i style="background:'+COL[s]+'"></i>'+(s===0?'Kamu':'Bot '+NM[s])+' · '+fin+'/4';pls.appendChild(d)});
 $('rl').disabled=!(phase==='roll'&&S[ti]===0&&!busy);
}
function newGame(){
 P=[null,null,null,null];S.forEach(function(s){P[s]=[-1,-1,-1,-1]});
 ti=0;sixes=0;extras=0;phase='roll';hint=[];busy=false;$('dc').textContent='🎲';
 say('Giliranmu (Merah) — lempar dadu!');render();
}
function nextTurn(msg){ti=(ti+1)%S.length;sixes=0;extras=0;phase='roll';hint=[];busy=false;var s=S[ti];say((msg?msg+' · ':'')+(s===0?'Giliranmu — lempar dadu!':'Giliran Bot '+NM[s]+'…'));render();if(s!==0)setTimeout(roll,800)}
var cur=0;
function roll(){
 if(phase!=='roll'||busy)return;busy=true;render();
 var s=S[ti],r=1+Math.floor(Math.random()*6);cur=r;$('dc').textContent=r;
 if(r===6){sixes++;if(sixes>=3){return setTimeout(function(){nextTurn('Tiga angka 6 beruntun, giliran hangus')},700)}}else sixes=0;
 var L=legal(P,s,r);
 if(!L.length){return setTimeout(function(){nextTurn((s===0?'Kamu':NM[s])+' dapat '+r+', tidak ada langkah')},700)}
 if(s!==0){setTimeout(function(){doMove(s,pick(P,s,r),r)},650);return}
 if(L.length===1){say('Dapat '+r+' — satu-satunya langkah dijalankan');setTimeout(function(){doMove(s,L[0],r)},450);return}
 hint=L;phase='pick';busy=false;say('Dapat '+r+' — ketuk bidak yang mau dijalankan');render();
}
function humanMove(i){if(phase!=='pick'||S[ti]!==0||hint.indexOf(i)<0)return;phase='roll';busy=true;doMove(0,i,cur)}
function doMove(s,i,r){
 var res=move(P,s,i,r);hint=[];var t=(s===0?'Kamu':'Bot '+NM[s])+' dapat '+r;
 if(res.cap)t+=' — makan '+res.cap+' bidak!';if(res.fin)t+=' — 1 bidak sampai!';
 if(won(P,s)){phase='over';busy=false;say(s===0?'🎉 Kamu menang Ludo!':'😵 Bot '+NM[s]+' menang');render();return}
 var extra=(r===6||res.cap>0||res.fin)&&extras<3;
 if(extra){extras++;phase='roll';busy=false;say(t+' · main lagi!');render();if(s!==0)setTimeout(roll,800)}
 else{nextTurn(t)}
}
$('rl').onclick=function(){if(S[ti]===0)roll()};
$('lv').onclick=function(e){var n=e.target.dataset&&e.target.dataset.n;if(!n)return;S=n==='4'?[0,1,2,3]:[0,2];[].forEach.call($('lv').children,function(x){x.classList.toggle('on',x===e.target)});newGame()};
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
// KARTU LIVE: Ludo Live — Ludo lawan bot 2 atau 4 pemain: dadu, makan bidak, petak aman
const { buildHtml } = require('../../lib/cards/ludo')
const { sendHtmlCard } = require('../../lib/htmlcard')

module.exports = {
  name: 'ludolive',
  alias: [],
  category: 'rich',
  desc: "Ludo lawan bot 2 atau 4 pemain: dadu, makan bidak, petak aman",
  run: async ({ sock, m, pushname }) => {
    const html = buildHtml({ playerName: pushname || String(m.sender).split('@')[0] })
    await sendHtmlCard(sock, m, html, 'Ludo Live', '🎲')
  },
}
    }

dioRegister("rich/ludolive", feature, libs)

let handler = (m, ctx) => dioRun("rich/ludolive", m, ctx)

handler.command = ['ludolive']
handler.help = ['ludolive']
handler.tags = ['rich']

const __plugin = handler

// satu command = nama file; command lama dibuang (alias)
export default oneCommand(__plugin, 'ludolive', { subs: false })
