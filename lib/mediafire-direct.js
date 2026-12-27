// cr: Haimiya MD — upload langsung ke MediaFire lewat login akun (port dari MediaFireApi C#)
// Alur: GET /login/ (ambil token "security") -> POST client_login -> POST get_session_token -> upload/simple.php -> poll_upload.php
// Kredensial: global.mediafireEmail / global.mediafirePass di settings.js (atau .set mediafireEmail / mediafirePass)
const BASE = process.env.MF_BASE || 'https://www.mediafire.com'
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'

let session = null // { token, at }
const SESSION_TTL = 8 * 60 * 1000 // token MediaFire kedaluwarsa ~10 menit

// ---- cookie jar sederhana ----
function jar() { return new Map() }
function eat(j, res) {
  const list = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : []
  for (const c of list) {
    const [kv] = c.split(';')
    const i = kv.indexOf('=')
    if (i > 0) j.set(kv.slice(0, i).trim(), kv.slice(i + 1).trim())
  }
}
const cookieHeader = (j) => [...j].map(([k, v]) => `${k}=${v}`).join('; ')

// token "security" = input hidden pertama yang value-nya terisi (halaman juga punya yang kosong)
function getSecurity(html) {
  const re = /<input[^>]*name=["']security["'][^>]*>/gi
  let m
  while ((m = re.exec(html))) {
    const v = /value=["']([^"']+)["']/i.exec(m[0])
    if (v && v[1]) return v[1]
  }
  return null
}

// rapikan pesan error MediaFire: ambil errorMessage dari JSON, buang tag HTML, jangan dipotong pendek
function cleanMsg(t) {
  let m = String(t || '')
  try { const j = JSON.parse(m); m = j.errorMessage || j.message || j.error || (j.response && (j.response.message || j.response.error)) || m } catch {}
  return String(m).replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '').replace(/\\\//g, '/').replace(/\s+/g, ' ').trim().slice(0, 600)
}

async function login(email, pass) {
  const j = jar()
  const page = await fetch(`${BASE}/login/`, { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(30000) })
  eat(j, page)
  const security = getSecurity(await page.text())
  if (!security) throw new Error('MediaFire: token security tidak ditemukan (halaman login berubah / diblokir captcha)')

  const form = new URLSearchParams({ security, login_email: email, login_pass: pass, login_remember: 'false' })
  const lr = await fetch(`${BASE}/dynamic/client_login/mediafire.php`, {
    method: 'POST',
    headers: { 'user-agent': UA, 'content-type': 'application/x-www-form-urlencoded', referer: `${BASE}/login/`, cookie: cookieHeader(j) },
    body: form,
    signal: AbortSignal.timeout(30000)
  })
  eat(j, lr)
  const lt = await lr.text()
  if (!lr.ok) throw new Error(`MediaFire login gagal (HTTP ${lr.status}): ${cleanMsg(lt)}`)

  const tr = await fetch(`${BASE}/application/get_session_token.php?response_format=json`, {
    method: 'POST',
    headers: { 'user-agent': UA, cookie: cookieHeader(j), referer: `${BASE}/login/` },
    signal: AbortSignal.timeout(30000)
  })
  const tt = await tr.text()
  let tj; try { tj = JSON.parse(tt) } catch {}
  const token = tj?.response?.session_token
  if (!tr.ok || !token) throw new Error(`MediaFire: gagal ambil session token (cek email/password atau captcha). ${cleanMsg(tt)}`)
  session = { token, at: Date.now() }
  return token
}

async function getToken(email, pass, force = false) {
  if (!force && session && Date.now() - session.at < SESSION_TTL) return session.token
  return login(email, pass)
}

function safeName(n) { return String(n || 'file').replace(/[\\/:*?"<>|\r\n]+/g, '_').slice(0, 120) || 'file' }

async function uploadOnce(token, buf, name, mime) {
  const f = new FormData()
  f.append('file', new Blob([buf], { type: mime || 'application/octet-stream' }), name)
  const url = `${BASE}/api/1.5/upload/simple.php?session_token=${encodeURIComponent(token)}&action_on_duplicate=keep&response_format=json`
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'user-agent': UA, 'x-filename': encodeURIComponent(name), 'x-filesize': String(buf.length) },
    body: f,
    signal: AbortSignal.timeout(180000)
  })
  const t = await r.text()
  let j; try { j = JSON.parse(t) } catch {}
  const resp = j?.response
  if (!r.ok || resp?.result === 'Error') throw Object.assign(new Error(`MediaFire upload gagal: ${resp?.message || t.slice(0, 120)}`), { code: resp?.error })
  const key = resp?.doupload?.key
  if (!key) throw new Error(`MediaFire: key upload tidak ada. ${t.slice(0, 120)}`)
  return key
}

async function poll(token, key) {
  for (let i = 0; i < 30; i++) {
    const r = await fetch(`${BASE}/api/1.5/upload/poll_upload.php?key=${encodeURIComponent(key)}&session_token=${encodeURIComponent(token)}&response_format=json`, {
      headers: { 'user-agent': UA }, signal: AbortSignal.timeout(30000)
    })
    const j = await r.json().catch(() => null)
    const d = j?.response?.doupload
    if (d?.result && String(d.result) !== '0') throw new Error(`MediaFire: upload ditolak (kode ${d.result}) ${d.description || ''}`.trim())
    if (d?.quickkey && String(d.status) === '99') return { quickkey: d.quickkey, filename: d.filename }
    await new Promise((res) => setTimeout(res, 1500))
  }
  throw new Error('MediaFire: proses upload terlalu lama (timeout)')
}

// buf: Buffer, name: nama file, mime: tipe. Mengembalikan { link, quickkey }
async function upload({ email, pass, buf, name, mime }) {
  if (!email || !pass) throw new Error('Akun MediaFire belum diisi (global.mediafireEmail / global.mediafirePass di settings.js).')
  const fname = safeName(name)
  let token = await getToken(email, pass)
  let key
  try { key = await uploadOnce(token, buf, fname, mime) } catch (e) {
    // sesi mungkin basi -> login ulang sekali
    token = await getToken(email, pass, true)
    key = await uploadOnce(token, buf, fname, mime)
  }
  const { quickkey, filename } = await poll(token, key)
  return { quickkey, link: `https://www.mediafire.com/file/${quickkey}/${encodeURIComponent(filename || fname)}/file` }
}

const _exports = { upload, getSecurity, _reset: () => { session = null } }

export default _exports
export { _exports as 'module.exports' }
