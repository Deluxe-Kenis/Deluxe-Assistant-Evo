// Penyimpanan game + dompet koin. Disimpan di database/games.json
//   { wallet: { '628xx': { name, coin, daily } }, ludo: {games}, monopoli: {games}, bj: {chats} }
// Haimiya belum punya sistem ekonomi, jadi dompet koin ini dipakai bersama oleh ludo, monopoli, dan blackjack.
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import _m25 from '../util.js'
const { digits } = _m25

const FILE = path.join(__dirname, '..', '..', 'database', 'games.json')
const START_COIN = 1000 // saldo awal pemain baru
let db = null

function load() {
  if (db) return db
  try { db = JSON.parse(fs.readFileSync(FILE, 'utf8')) } catch { db = {} }
  if (!db || typeof db !== 'object') db = {}
  if (!db.wallet || typeof db.wallet !== 'object') db.wallet = {}
  return db
}

function save() {
  try {
    fs.mkdirSync(path.dirname(FILE), { recursive: true })
    const tmp = FILE + '.tmp'
    fs.writeFileSync(tmp, JSON.stringify(load(), null, 2))
    fs.renameSync(tmp, FILE)
  } catch (e) {
    console.error('[games:save]', e.message)
  }
}

// satu "kotak data" per game: store('ludo') -> { games: {} }
const store = (key) => {
  const d = load()
  if (!d[key] || typeof d[key] !== 'object') d[key] = {}
  return d[key]
}

const idOf = (jid) => String(jid || '').split('@')[0].split(':')[0]
const walletKey = (jid) => digits(idOf(jid))

function wallet(jid, name) {
  const w = load().wallet
  const k = walletKey(jid)
  if (!w[k]) w[k] = { name: name || k, coin: START_COIN, daily: '' }
  if (name) w[k].name = name
  return w[k]
}
const coinOf = (jid, name) => Number(wallet(jid, name).coin) || 0
function addCoin(jid, n, name) {
  const u = wallet(jid, name)
  u.coin = Math.max(0, Math.floor((Number(u.coin) || 0) + n))
  return u.coin
}

const _exports = { store, save, wallet, coinOf, addCoin, idOf, walletKey, START_COIN }

export default _exports
export { _exports as 'module.exports' }
