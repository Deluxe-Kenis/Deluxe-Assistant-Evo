// votech — vote poll postingan saluran WhatsApp (owner saja).
// Sebelumnya file ini terenkripsi (AES) sehingga tidak bisa diaudit; isinya sudah dibuka & diperiksa:
// hanya memanggil API https://pollchbyjiyyad-21.vercel.app (kirim link postingan + pesan), tanpa akses sesi/akun.
// Catatan: untuk menembus limit, kode ini mengambil proxy gratis dari api.ikyyxd.my.id & proxyscrape.com.
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const y=require("axios"),k="Fahridevz",$="https://whatsapp.com/channel/0029Vb8guQSDOQIRVSev7F0B",h="https://pollchbyjiyyad-21.vercel.app",x=/^https?:\/\/(?:www\.)?whatsapp\.com\/channel\/[\w-]+\/\d+/i;let l=[],A=0,m=0,f=null;async function S(){if(f!==null)return f;try{const t=require("https-proxy-agent"),n=require("socks-proxy-agent");f={HttpsProxyAgent:t.HttpsProxyAgent||t,SocksProxyAgent:n.SocksProxyAgent||n}}catch{f=!1}return f}async function T(){const t=Date.now();if(l.length&&t-m<3e5)return l;const n=[];try{const e=await y.get("https://api.ikyyxd.my.id/v2l/proxy-free/ikyy-xsample",{timeout:8e3});if(Array.isArray(e.data))for(const r of e.data){if(typeof r!="string"||!r.includes(":"))continue;const s=r.trim().split(":");s.length>=4&&n.push({type:"http",url:`http://${s[2]}:${s[3]}@${s[0]}:${s[1]}`})}}catch{}if(n.length<5)try{const e=await y.get("https://api.proxyscrape.com/v4/free-proxy-list/get?request=display_proxies&proxy_format=protocolipport&format=text&protocol=socks5&timeout=5000",{timeout:8e3});if(typeof e.data=="string")for(const r of e.data.split(`
`)){const s=r.trim();s.startsWith("socks5://")&&n.push({type:"socks5",url:s})}}catch{}return n.length&&(l=n,m=t),l}async function P(){const t=await S();if(!t||(await T(),!l.length))return null;const n=l[A++%l.length];return n.type==="socks5"?new t.SocksProxyAgent(n.url):new t.HttpsProxyAgent(n.url)}async function d(t,{method:n,data:e,timeout:r,agent:s}){const i={"User-Agent":"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",Accept:"application/json, text/plain, */*","Content-Type":"application/json",Origin:h,Referer:`${h}/`};return(await y({method:n,url:`${h}${t}`,headers:i,data:e,timeout:r,...s?{httpAgent:s,httpsAgent:s,proxy:!1}:{}})).data}async function w(t,{method:n="GET",data:e,timeout:r=25e3,forceProxy:s=!1}={}){let i=null;if(!s)try{return await d(t,{method:n,data:e,timeout:r,agent:null})}catch(a){i=a;const c=a.response?.status||0;if(!(c===429||c===403||["ECONNRESET","ETIMEDOUT"].includes(a.code)))throw a}const p=3;for(let a=1;a<=p;a++){const c=await P();if(!c)break;try{return await d(t,{method:n,data:e,timeout:r,agent:c})}catch(o){i=o}}throw i}function u(t){if(t==null)return"";if(typeof t=="string")return t.trim();if(typeof t=="number"||typeof t=="boolean")return String(t);if(t instanceof Error)return t.message||String(t);if(typeof t=="object"){for(const n of["message","error","msg","detail","reason","result"]){const e=u(t[n]);if(e)return e}try{return JSON.stringify(t).slice(0,300)}catch{return"Error tidak dikenali"}}return String(t)}function g(t){const n=t?.response?.status,e=t?.response?.data;let r="";return typeof e=="string"&&e?r=/<html|<!doctype/i.test(e)?`Server API mengembalikan halaman error${n?` (HTTP ${n})`:""}`:e.slice(0,200):e&&(r=u(e)),r||(r=u(t?.message)||u(t)||"Error tidak dikenali"),n&&!r.includes(`${n}`)&&(r+=` (HTTP ${n})`),r}async function E(t,n){const e=await w("/api/vote",{method:"POST",data:{url:t,pesan:String(n).trim()}});if(e?.status===!0&&e.result)return e.result;throw new Error(u(e?.error)||u(e?.message)||u(e)||"Respon API tidak dikenali")}async function b(){const t=await w("/");return typeof t=="string"&&t.includes("JIYYAD TOOLS")}export default {name:"votech",alias:["votesaluran"],category:"channel",owner:!0,desc:"Vote poll postingan saluran WhatsApp",async run({text:t,prefix:n,reply:e}){const r=n||".",s=String(t||"").trim().split(/\s+/).filter(Boolean),i=Date.now();if(!s.length)return e(`Format:
${r}votech <link postingan saluran> <pesan>
${r}votech status

Contoh:
${r}votech https://whatsapp.com/channel/0029VbDyL6d9RZAh3JjEM325/100 vote`);if(s[0].toLowerCase()==="status")try{const o=await b();return e(`\u{1F4E1} *Status Vote API*

\u2022 Server : ${h}
\u2022 Status : ${o?"Online \u2705":"Tidak merespon \u274C"}
\u2022 Waktu  : ${Date.now()-i}ms`)}catch(o){return e(`\u274C Gagal cek status: ${g(o)}`)}const[p,...a]=s,c=a.join(" ").trim();if(!x.test(p))return e(`Link harus berupa link *postingan* saluran (ada nomor postingan di belakang).
Contoh: https://whatsapp.com/channel/0029VbDyL6d9RZAh3JjEM325/100`);if(!c)return e(`Pesan vote diperlukan.
Contoh: ${r}votech ${p} vote`);try{const o=await E(p,c);return e(`\u2705 *Vote Terkirim*

\u2022 Saluran : ${o.channel??"-"}
\u2022 Post    : ${o.post??"-"}
\u2022 Total   : ${o.total??"-"}
\u2022 Berhasil: ${o.success??"-"}
\u2022 Gagal   : ${o.failed??"-"}
\u2022 Waktu   : ${Date.now()-i}ms

${o.message||"Vote berhasil dikirim"}

_Creator: ${k} \u2022 ${$}_`)}catch(o){return console.error("[VOTECH]",g(o)),e(`\u274C Gagal vote: ${g(o)}`)}}};
