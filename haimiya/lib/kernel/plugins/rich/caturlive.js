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
    "cards/catur": (module, exports, require) => {
const { BASE_CSS, safeJson } = require("../htmlcard");
const BODY = String.raw`<style>
__BASECSS__
.cb{display:grid;grid-template-columns:repeat(8,1fr);border:2px solid var(--line);border-radius:8px;overflow:hidden;user-select:none}
.q{aspect-ratio:1;display:flex;align-items:center;justify-content:center;font-size:29px;line-height:1;position:relative;cursor:pointer}
.q.l{background:#c9cfe6}.q.d{background:#6b77a8}
.q.w{color:#fff;text-shadow:0 0 2px #000,0 0 2px #000,0 1px 3px #000}
.q.k{color:#14172b;text-shadow:0 0 1px #fff,0 0 2px rgba(255,255,255,.6)}
.q.lm{box-shadow:inset 0 0 0 100px rgba(250,204,21,.35)}
.q.ck{box-shadow:inset 0 0 0 100px rgba(239,68,68,.6)}
.q.sel{box-shadow:inset 0 0 0 3px #22d3ee}
.q.tg::after{content:"";width:30%;height:30%;border-radius:50%;background:rgba(15,23,42,.45);position:absolute}
.q.tc{box-shadow:inset 0 0 0 3px rgba(239,68,68,.9)}
.q i{position:absolute;font-style:normal;font-size:8px;opacity:.7;color:#111}
.q i.f{left:2px;bottom:1px}.q i.r{right:2px;top:1px}
.pp{display:flex;gap:6px;justify-content:center;margin:8px 0;align-items:center;font-size:12px;font-weight:700}
.pp button{width:44px;height:44px;border-radius:10px;border:1px solid var(--line);background:var(--card);color:#fff;font-size:26px;cursor:pointer;text-shadow:0 0 2px #000}
.msg{font-size:13px;font-weight:800;min-height:20px;margin:8px 0;text-align:center}
</style>
<div class="stage"><div class="app">
<div class="top"><div class="logo">♟️</div><div class="meta"><div class="title">Catur Live</div><div class="sub" id="who"></div></div></div>
<div class="chips" id="lv"><button class="chip" data-l="1">Mudah</button><button class="chip on" data-l="2">Sedang</button><button class="chip" data-l="3">Sulit</button></div>
<div class="cb" id="cb"></div>
<div class="pp hide" id="pp"></div>
<div class="msg" id="msg"></div>
<div class="row"><button class="btn alt" id="un" style="flex:1">↩ Batal Langkah</button><button class="btn alt" id="nw" style="flex:1">⟳ Main Baru</button></div>
<div class="muted" style="margin-top:8px;text-align:center">Kamu putih (bawah). Ketuk bidak, lalu ketuk petak tujuan. Rokade, en passant, dan promosi didukung.</div>
</div></div>
<script>
(function(){
var CFG=__CFG__;
var $=function(i){return document.getElementById(i)};
$('who').textContent='Pemain: '+CFG.nama;
//<engine>
var N8=[[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]],KD=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
var VAL={p:100,n:320,b:330,r:500,q:900,k:0};
function init(){var b=[],i,back='rnbqkbnr';for(i=0;i<64;i++)b.push('');for(i=0;i<8;i++){b[i]=back[i];b[8+i]='p';b[48+i]='P';b[56+i]=back[i].toUpperCase()}return {b:b,t:'w',cas:'KQkq',ep:-1,hm:0}}
function attacked(b,sq,by){
 var r=sq>>3,c=sq&7,i,d,rr,cc,p,w=by==='w';
 var pr=w?r+1:r-1,pp=w?'P':'p';
 if(pr>=0&&pr<8){if(c>0&&b[pr*8+c-1]===pp)return true;if(c<7&&b[pr*8+c+1]===pp)return true}
 var kn=w?'N':'n';for(i=0;i<8;i++){rr=r+N8[i][0];cc=c+N8[i][1];if(rr>=0&&rr<8&&cc>=0&&cc<8&&b[rr*8+cc]===kn)return true}
 var kg=w?'K':'k';for(i=0;i<8;i++){rr=r+KD[i][0];cc=c+KD[i][1];if(rr>=0&&rr<8&&cc>=0&&cc<8&&b[rr*8+cc]===kg)return true}
 var Bq=w?'BQ':'bq',Rq=w?'RQ':'rq';
 for(i=0;i<8;i++){d=KD[i];rr=r+d[0];cc=c+d[1];while(rr>=0&&rr<8&&cc>=0&&cc<8){p=b[rr*8+cc];if(p){var dg=d[0]!==0&&d[1]!==0;if((dg&&Bq.indexOf(p)>=0)||(!dg&&Rq.indexOf(p)>=0))return true;break}rr+=d[0];cc+=d[1]}}
 return false}
function promo(out,f,t){['q','r','b','n'].forEach(function(x){out.push({f:f,t:t,pr:x})})}
function gen(s){
 var b=s.b,w=s.t==='w',opp=w?'b':'w',out=[],f,i,r,c,p,u,rr,cc,to,q;
 for(f=0;f<64;f++){p=b[f];if(!p||(p<'a')!==w)continue;r=f>>3;c=f&7;u=p.toUpperCase();
  if(u==='P'){
   var dr=w?-1:1,sr=w?6:1,pr=w?0:7;rr=r+dr;
   if(rr>=0&&rr<8){
    if(!b[rr*8+c]){to=rr*8+c;if(rr===pr)promo(out,f,to);else{out.push({f:f,t:to});if(r===sr&&!b[(r+2*dr)*8+c])out.push({f:f,t:(r+2*dr)*8+c,dp:1})}}
    for(var dc=-1;dc<=1;dc+=2){cc=c+dc;if(cc<0||cc>7)continue;to=rr*8+cc;q=b[to];
     if(q&&(q<'a')!==w){if(rr===pr)promo(out,f,to);else out.push({f:f,t:to})}
     else if(!q&&to===s.ep)out.push({f:f,t:to,ep:1})}
   }
  }else if(u==='N'||u==='K'){
   var dl=u==='N'?N8:KD;
   for(i=0;i<8;i++){rr=r+dl[i][0];cc=c+dl[i][1];if(rr<0||rr>7||cc<0||cc>7)continue;to=rr*8+cc;q=b[to];if(!q||(q<'a')!==w)out.push({f:f,t:to})}
   if(u==='K'){
    var base=w?60:4,ks=w?'K':'k',qs=w?'Q':'q',rk=w?'R':'r';
    if(f===base&&!attacked(b,base,opp)){
     if(s.cas.indexOf(ks)>=0&&!b[base+1]&&!b[base+2]&&b[base+3]===rk&&!attacked(b,base+1,opp)&&!attacked(b,base+2,opp))out.push({f:f,t:base+2,cs:1});
     if(s.cas.indexOf(qs)>=0&&!b[base-1]&&!b[base-2]&&!b[base-3]&&b[base-4]===rk&&!attacked(b,base-1,opp)&&!attacked(b,base-2,opp))out.push({f:f,t:base-2,cs:2});
    }
   }
  }else{
   for(i=0;i<8;i++){var d=KD[i],dg=d[0]!==0&&d[1]!==0;if(u==='B'&&!dg)continue;if(u==='R'&&dg)continue;
    rr=r+d[0];cc=c+d[1];
    while(rr>=0&&rr<8&&cc>=0&&cc<8){to=rr*8+cc;q=b[to];if(!q)out.push({f:f,t:to});else{if((q<'a')!==w)out.push({f:f,t:to});break}rr+=d[0];cc+=d[1]}}
  }
 }
 return out}
function make(s,m){
 var b=s.b.slice(),p=b[m.f],w=p<'a',cas=s.cas,ep=-1,hm=(p.toUpperCase()==='P'||b[m.t])?0:s.hm+1;
 b[m.t]=m.pr?(w?m.pr.toUpperCase():m.pr):p;b[m.f]='';
 if(m.ep)b[w?m.t+8:m.t-8]='';
 if(m.cs===1){b[m.t-1]=b[m.t+1];b[m.t+1]=''}
 if(m.cs===2){b[m.t+1]=b[m.t-2];b[m.t-2]=''}
 if(m.dp)ep=(m.f+m.t)/2;
 if(p==='K')cas=cas.replace('K','').replace('Q','');
 if(p==='k')cas=cas.replace('k','').replace('q','');
 [m.f,m.t].forEach(function(q){if(q===63)cas=cas.replace('K','');if(q===56)cas=cas.replace('Q','');if(q===7)cas=cas.replace('k','');if(q===0)cas=cas.replace('q','')});
 return {b:b,t:s.t==='w'?'b':'w',cas:cas,ep:ep,hm:hm}}
function kingSq(b,w){var k=w?'K':'k';for(var i=0;i<64;i++)if(b[i]===k)return i;return -1}
function inCheck(s){var w=s.t==='w';return attacked(s.b,kingSq(s.b,w),w?'b':'w')}
function legal(s){var out=[],g=gen(s),w=s.t==='w',opp=w?'b':'w',kc=w?'K':'k',ks=kingSq(s.b,w);for(var i=0;i<g.length;i++){var m=g[i],n=make(s,m),k=s.b[m.f]===kc?m.t:ks;if(!attacked(n.b,k,opp))out.push(m)}return out}
function perft(s,d){if(d===0)return 1;var L=legal(s);if(d===1)return L.length;var n=0;for(var i=0;i<L.length;i++)n+=perft(make(s,L[i]),d-1);return n}
function insuff(b){var n=0,x='';for(var i=0;i<64;i++){var p=b[i];if(p&&p.toLowerCase()!=='k'){n++;x=p.toLowerCase()}}return n===0||(n===1&&(x==='n'||x==='b'))}
function key(s){return s.b.join('')+s.t+s.cas+(s.ep>=0?s.ep:'')}
// ---- AI ----
function pst(u,i,w){var r=i>>3,c=i&7,rr=w?7-r:r,cen=(3.5-Math.abs(c-3.5))+(3.5-Math.abs(r-3.5));
 if(u==='p')return rr*5+(c>=2&&c<=5?cen*2:0);
 if(u==='n')return cen*7-(rr===0?10:0);
 if(u==='b')return cen*4;
 if(u==='r')return rr===6?15:0;
 if(u==='q')return cen*1.5;
 return rr===0?10:-cen*2}
function ev(s){var sc=0;for(var i=0;i<64;i++){var p=s.b[i];if(!p)continue;var w=p<'a',u=p.toLowerCase(),v=VAL[u]+pst(u,i,w);sc+=w?v:-v}return s.t==='w'?sc:-sc}
var NODES=0,STOP=false,DL=0,TL3=1000;
function tick(){if((++NODES&255)===0&&Date.now()>DL)STOP=true}
function mscore(s,m){var v=s.b[m.t],sc=Math.random()*.5;if(v)sc+=10*VAL[v.toLowerCase()]-VAL[s.b[m.f].toLowerCase()]+1000;else if(m.ep)sc+=1000;if(m.pr)sc+=800;return sc}
function order(s,L){var k=L.map(function(m){return [mscore(s,m),m]});k.sort(function(x,y){return y[0]-x[0]});for(var i=0;i<L.length;i++)L[i]=k[i][1]}
function qs(s,a,b,qd){
 var st=ev(s);if(st>=b)return st;if(st>a)a=st;if(qd<=0)return a;
 tick();if(STOP)return 0;
 var w=s.t==='w',opp=w?'b':'w',kc=w?'K':'k',ks=kingSq(s.b,w);
 var L=gen(s).filter(function(m){return s.b[m.t]||m.ep||m.pr==='q'});order(s,L);
 for(var i=0;i<L.length;i++){var m=L[i],n=make(s,m),k=s.b[m.f]===kc?m.t:ks;if(attacked(n.b,k,opp))continue;var v=-qs(n,-b,-a,qd-1);if(STOP)return 0;if(v>a){a=v;if(a>=b)break}}
 return a}
function nega(s,d,a,b,ply){
 tick();if(STOP)return 0;
 var L=legal(s);
 if(!L.length)return inCheck(s)?-30000+ply:0;
 if(s.hm>=100||insuff(s.b))return 0;
 if(d<=0)return qs(s,a,b,4);
 order(s,L);
 for(var i=0;i<L.length;i++){var v=-nega(make(s,L[i]),d-1,-b,-a,ply+1);if(STOP)return 0;if(v>a){a=v;if(a>=b)break}}
 return a}
function bestMove(s,lv){
 var L=legal(s);if(!L.length)return null;var best=L[0],i,v,a;
 if(lv===1){var bs=-1e9;L.forEach(function(m){var n=make(s,m);v=-ev(n)+Math.random()*150+(s.b[m.t]?60:0);if(v>bs){bs=v;best=m}});return best}
 NODES=0;STOP=false;order(s,L);
 if(lv===2){DL=Date.now()+1e9;a=-1e9;for(i=0;i<L.length;i++){v=-nega(make(s,L[i]),1,-1e9,1e9,1)+Math.random()*10;if(v>a){a=v;best=L[i]}}return best}
 DL=Date.now()+TL3;
 for(var d=1;d<=7;d++){
  var al=-1e9,cb=L[0];
  for(i=0;i<L.length;i++){v=-nega(make(s,L[i]),d-1,-1e9,-al,1);if(STOP)break;if(v>al){al=v;cb=L[i]}}
  if(STOP)break;
  best=cb;L.splice(L.indexOf(cb),1);L.unshift(cb);
  if(al>25000)break;
 }
 return best}
//</engine>
var GL={k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟\uFE0E'};
var G={s:null,hist:[],sel:-1,mv:[],lm:null,over:false,think:false,lv:2,keys:{},pend:null},sq=[];
function say(t){$('msg').textContent=t}
function build(){var cb=$('cb');cb.innerHTML='';sq=[];for(var i=0;i<64;i++){var e=document.createElement('div');e.className='q';(function(ix){e.onclick=function(){tap(ix)}})(i);cb.appendChild(e);sq.push(e)}}
function render(){
 var s=G.s,ck=G.over||true?inCheck(s):false,kq=ck?kingSq(s.b,s.t==='w'):-1;
 for(var i=0;i<64;i++){
  var p=s.b[i],e=sq[i],cls='q '+(((i>>3)+(i&7))%2?'d':'l');
  if(p)cls+=p<'a'?' w':' k';
  if(G.lm&&(G.lm[0]===i||G.lm[1]===i))cls+=' lm';
  if(i===kq)cls+=' ck';
  if(G.sel===i)cls+=' sel';
  var isT=G.mv.some(function(m){return m.t===i});
  if(isT)cls+=p?' tc':' tg';
  e.className=cls;e.textContent=p?GL[p.toLowerCase()]:'';
 }
}
function recordKey(){var k=key(G.s);G.keys[k]=(G.keys[k]||0)+1;return G.keys[k]}
function rebuildKeys(){G.keys={};G.hist.forEach(function(s){var k=key(s);G.keys[k]=(G.keys[k]||0)+1})}
function endCheck(){
 var s=G.s,L=legal(s);
 if(!L.length){G.over=true;if(inCheck(s))say(s.t==='w'?'😵 Skakmat! Bot menang':'🎉 Skakmat! Kamu menang!');else say('🤝 Remis — stalemate (tidak ada langkah legal)');return true}
 if(s.hm>=100){G.over=true;say('🤝 Remis — aturan 50 langkah');return true}
 if(insuff(s.b)){G.over=true;say('🤝 Remis — bidak tidak cukup untuk skakmat');return true}
 if(G.keys[key(s)]>=3){G.over=true;say('🤝 Remis — posisi berulang 3 kali');return true}
 say(inCheck(s)?(s.t==='w'?'⚠️ Skak! Selamatkan rajamu':'✅ Skak untuk bot'):(s.t==='w'?'Giliranmu (putih)':'Bot berpikir…'));return false}
function apply(m){
 var n=make(G.s,m);n.lm=[m.f,m.t];G.s=n;G.hist.push(n);G.lm=n.lm;G.sel=-1;G.mv=[];G.pend=null;$('pp').className='pp hide';
 recordKey();render();return endCheck()}
function tap(i){
 if(G.over||G.think||G.s.t!=='w')return;
 var p=G.s.b[i];
 if(G.sel>=0){
  var cand=G.mv.filter(function(m){return m.t===i});
  if(cand.length){
   if(cand.length>1&&cand[0].pr){showPromo(cand);return}
   if(!apply(cand[0]))botTurn();return}
 }
 if(p&&p<'a'){G.sel=i;G.mv=legal(G.s).filter(function(m){return m.f===i});render()}
 else{G.sel=-1;G.mv=[];render()}
}
function showPromo(cand){
 var pp=$('pp');pp.innerHTML='';pp.className='pp';var lab=document.createElement('span');lab.textContent='Promosi ke:';pp.appendChild(lab);
 ['q','r','b','n'].forEach(function(x){var b=document.createElement('button');b.textContent=GL[x];b.onclick=function(){var m=cand.filter(function(c){return c.pr===x})[0];if(m&&!apply(m))botTurn()};pp.appendChild(b)});
}
function botTurn(){
 G.think=true;say('Bot berpikir…');
 setTimeout(function(){var m=bestMove(G.s,G.lv);G.think=false;if(m)apply(m)},90);
}
function newGame(){G.s=init();G.s.lm=null;G.hist=[G.s];G.sel=-1;G.mv=[];G.lm=null;G.over=false;G.think=false;G.pend=null;G.keys={};recordKey();$('pp').className='pp hide';say('Giliranmu (putih)');render()}
$('nw').onclick=newGame;
$('un').onclick=function(){
 if(G.think||G.hist.length<=1)return;
 G.hist.pop();if(G.hist.length>1&&G.hist[G.hist.length-1].t==='b')G.hist.pop();
 G.s=G.hist[G.hist.length-1];G.lm=G.s.lm||null;G.sel=-1;G.mv=[];G.over=false;$('pp').className='pp hide';rebuildKeys();say('Giliranmu (putih)');render()};
$('lv').onclick=function(e){var l=e.target.dataset&&e.target.dataset.l;if(!l)return;G.lv=+l;[].forEach.call($('lv').children,function(x){x.classList.toggle('on',x===e.target)})};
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
// KARTU LIVE: Catur Live — Catur lawan bot 3 level: rokade, en passant, promosi, skakmat
const { buildHtml } = require('../../lib/cards/catur')
const { sendHtmlCard } = require('../../lib/htmlcard')

module.exports = {
  name: 'caturlive',
  alias: [],
  category: 'rich',
  desc: "Catur lawan bot 3 level: rokade, en passant, promosi, skakmat",
  run: async ({ sock, m, pushname }) => {
    const html = buildHtml({ playerName: pushname || String(m.sender).split('@')[0] })
    await sendHtmlCard(sock, m, html, 'Catur Live', '♟️')
  },
}
    }

dioRegister("rich/caturlive", feature, libs)

let handler = (m, ctx) => dioRun("rich/caturlive", m, ctx)

handler.command = ['caturlive']
handler.help = ['caturlive']
handler.tags = ['rich']

const __plugin = handler

// satu command = nama file; command lama dibuang (alias)
export default oneCommand(__plugin, 'caturlive', { subs: false })
