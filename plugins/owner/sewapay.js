// Compra de alquiler del bot con PAGO MANUAL (sin pasarela, el método de pago lo configura el owner).
// Reemplaza a buysewagc de Rzx. Activa el alquiler mediante el helper plugins/owner/sewa.js.
//
// Comprador (en el grupo que quiere alquilar):
//   #buysewa                      ver paquetes y precios          #buysewa <1|3|6|12|permanen>   crear pedido
//   #bayar <id>                   enviar comprobante (envía/responde imagen del comprobante)               #batalsewa <id>   cancelar pedido
// Owner:
//   #accsewa <id>                 aceptar pago -> alquiler activo automáticamente    #tolaksewa <id> [motivo]
//   #ordersewa                    lista de pedidos pendientes (pending / paid_wait)
//   #setpayment                   ver/configurar métodos de pago:
//       #setpayment add <nombre> | <número/cuenta> | <titular>     #setpayment del <nº>
//       #setpayment qris   (envía/responde imagen QRIS)  |  #setpayment qris off
//       #setpayment kodeunik on|off     #setpayment ttl <minutos>     #setpayment catatan <texto>
// Datos: database/sewa_order.json, database/sewa-qris.jpg; métodos de pago en config (sewaPayment, etc.).
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const __dirname = import.meta.dirname
import fs from 'fs'
import path from 'path'
import config from '../../lib/config.js'

const DB = path.join(__dirname, '..', '..', 'database')
const FILE = path.join(DB, 'sewa_order.json')
const QRIS = path.join(DB, 'sewa-qris.jpg')
const PACKS = {
  1: { key: 'bulan1', days: 30, label: '1 Mes' },
  3: { key: 'bulan3', days: 90, label: '3 Meses' },
  6: { key: 'bulan6', days: 180, label: '6 Meses' },
  12: { key: 'bulan12', days: 360, label: '12 Meses' },
  permanen: { key: 'permanen', days: 0, permanent: true, label: 'Permanente' }
}
const PACK_ALIAS = { perm: 'permanen', permanent: 'permanen', lifetime: 'permanen', selamanya: 'permanen', '1b': 1, '3b': 3, '6b': 6, '12b': 12 }

// ───────── datos ─────────
const read = () => { try { const a = JSON.parse(fs.readFileSync(FILE, 'utf8')); return Array.isArray(a) ? a : [] } catch { return [] } }
const write = (l) => { fs.mkdirSync(DB, { recursive: true }); const t = FILE + '.tmp'; fs.writeFileSync(t, JSON.stringify(l, null, 2)); fs.renameSync(t, FILE) }
const patch = (id, fn) => { const l = read(); const o = l.find((v) => v.id === id); if (o) { fn(o); write(l) } return o }
const sw = () => require('../../lib/loader').findPlugin('sewa')?.api
const methods = () => [].concat(config.get('sewaPayment') || []).filter((x) => x && x.name)
const uniqueOn = () => String(config.get('sewaKodeUnik')) !== 'false'
const ttlMin = () => Math.max(5, Number(config.get('sewaOrderTtl')) || 60)
const note = () => String(config.get('sewaPayNote') || '')
const num = (j) => String(j || '').split('@')[0].split(':')[0]

function newId(list) {
  for (let i = 0; i < 50; i++) {
    const id = 'SW' + String(Math.floor(1000 + Math.random() * 9000))
    if (!list.some((o) => o.id === id)) return id
  }
  return 'SW' + Date.now().toString().slice(-6)
}
// los pedidos pendientes que superan el tiempo límite pasan automáticamente a expired
function sweep() {
  const l = read(); let ch = false
  for (const o of l) if (o.status === 'pending' && Date.now() > o.expiresAt) { o.status = 'expired'; ch = true }
  if (ch) write(l)
  return l
}
const getOrder = (id) => sweep().find((o) => o.id === String(id || '').toUpperCase())

function payInfo(rp) {
  const ms = methods()
  let t = ''
  if (ms.length) t += ms.map((x, i) => `${i + 1}. *${x.name}*${x.number ? `\n   ${x.number}` : ''}${x.holder ? `\n   a nombre de ${x.holder}` : ''}`).join('\n')
  if (fs.existsSync(QRIS)) t += `${t ? '\n' : ''}📷 *QRIS* (escanea la imagen de arriba)`
  if (!t) t = '_El owner aún no configuró métodos de pago. Contacta al owner para pagar._'
  return t
}
const ownerJids = () => { try { return require('../../lib/access').allOwners().map((n) => n + '@s.whatsapp.net') } catch { return [] } }
async function notifyOwners(sock, content) {
  for (const j of ownerJids()) { await sock.sendMessage(j, content).catch(() => {}) }
}
const orderLine = (o) => `*${o.id}* • ${o.groupName || o.jid}\n   ${o.packLabel} • ${sw().rupiah(o.total)} • ${o.status === 'paid_wait' ? '⏳ esperando confirmación' : o.status === 'pending' ? '🕐 sin pagar' : o.status}`

export default [
  {
    platform: 'whatsapp', name: 'buysewa', alias: ['buysewagc', 'ordersewagc'], category: 'store', group: true,
    desc: 'Alquilar el bot (pago manual): #buysewa <1|3|6|12|permanen>',
    async run({ sock, m, args, prefix: p, reply }) {
      const api = sw()
      if (!api) return reply('La función de alquiler aún no está activa.')
      const pr = api.price()
      if (!m.isGroup) return reply(`Usa este comando en el grupo que quieres alquilar.\nEjemplo: ${p}buysewa 1`)
      let raw = String(args[0] || '').toLowerCase()
      if (!raw) {
        return reply(`*🛒 ALQUILAR ${String(api.botName()).toUpperCase()}*\n\n│▣ 1 Mes: ${api.rupiah(pr.bulan1)}  → ${p}buysewa 1\n│▣ 3 Meses: ${api.rupiah(pr.bulan3)}  → ${p}buysewa 3\n│▣ 6 Meses: ${api.rupiah(pr.bulan6)}  → ${p}buysewa 6\n│▣ 12 Meses: ${api.rupiah(pr.bulan12)}  → ${p}buysewa 12\n│▣ Permanente: ${api.rupiah(pr.permanen)}  → ${p}buysewa permanen\n\nTras hacer el pedido, paga según las indicaciones y envía el comprobante con *${p}bayar <id del pedido>*.`)
      }
      if (PACK_ALIAS[raw] !== undefined) raw = String(PACK_ALIAS[raw])
      const pack = PACKS[raw]
      if (!pack) return reply(`Paquete no reconocido. Elige 1, 3, 6, 12 o permanen.\nEjemplo: ${p}buysewa 1`)
      const list = sweep()
      const dupe = list.find((o) => o.jid === m.chat && ['pending', 'paid_wait'].includes(o.status) && o.buyer === m.sender)
      if (dupe) return reply(`Todavía tienes un pedido para este grupo:\n${orderLine(dupe)}\n\nComplétalo con *${p}bayar ${dupe.id}* o cancélalo con *${p}batalsewa ${dupe.id}*.`)
      const base = Number(pr[pack.key]) || 0
      if (!base) return reply('El owner aún no configuró el precio de este paquete.')
      const kode = uniqueOn() ? Math.floor(1 + Math.random() * 99) : 0
      const meta = await sock.groupMetadata(m.chat).catch(() => null)
      const id = newId(list)
      const o = {
        id, jid: m.chat, groupName: meta?.subject || '', buyer: m.sender, buyerName: m.pushName || '',
        pack: raw, packLabel: pack.label, days: pack.days, permanent: !!pack.permanent,
        harga: base, kode, total: base + kode, status: 'pending', createdAt: Date.now(), expiresAt: Date.now() + ttlMin() * 60000
      }
      write([...list, o])
      const teks = `*🧾 PEDIDO DE ALQUILER ${id}*\n\n👥 Grupo: ${o.groupName || m.chat}\n📦 Paquete: ${pack.label}\n💰 Precio: ${api.rupiah(base)}${kode ? `\n🔢 Código único: ${kode}` : ''}\n*💳 TOTAL A PAGAR: ${api.rupiah(o.total)}*\n⏳ Límite de pago: ${ttlMin()} minutos\n\n*Métodos de pago:*\n${payInfo()}${note() ? `\n\n📝 ${note()}` : ''}\n\nTras transferir, envía el comprobante (imagen) con el caption *${p}bayar ${id}* o responde a la imagen del comprobante con *${p}bayar ${id}*.\nCancelar: ${p}batalsewa ${id}`
      if (fs.existsSync(QRIS)) return sock.sendMessage(m.chat, { image: fs.readFileSync(QRIS), caption: teks }, { quoted: m.msg })
      return reply(teks)
    }
  },

  {
    platform: 'whatsapp', name: 'bayar', alias: ['konfirmsewa'], category: 'store',
    desc: 'Enviar comprobante de pago del alquiler: #bayar <id> (envía/responde imagen del comprobante)',
    async run({ sock, m, args, prefix: p, reply }) {
      const api = sw()
      const id = String(args[0] || '').toUpperCase()
      if (!id) return reply(`Ejemplo: ${p}bayar SW1234 (envía o responde a la imagen del comprobante de transferencia)`)
      const o = getOrder(id)
      if (!o) return reply('❌ Pedido no encontrado.')
      if (o.buyer !== m.sender && !require('../../lib/access').isOwner([m.sender, ...(m.altIds || [])])) return reply('❌ Este pedido no es tuyo.')
      if (o.status === 'expired') return reply('⌛ El pedido ya venció. Crea uno nuevo con #buysewa.')
      if (o.status === 'paid') return reply('✅ Este pedido ya está pagado y el alquiler activo.')
      if (o.status === 'canceled' || o.status === 'rejected') return reply('❌ Este pedido ya fue cerrado. Crea uno nuevo con #buysewa.')
      const img = m.isImage ? m : m.quoted?.type === 'imageMessage' ? m.quoted : null
      if (!img) return reply(`Envía el comprobante de transferencia como *imagen* con el caption ${p}bayar ${id}, o responde a la imagen del comprobante con este comando.`)
      let buf
      try { buf = await img.download() } catch { return reply('❌ No se pudo descargar la imagen. Intenta enviarla de nuevo.') }
      patch(id, (x) => { x.status = 'paid_wait'; x.proofAt = Date.now() })
      await notifyOwners(sock, {
        image: buf,
        caption: `💰 *COMPROBANTE DE PAGO DEL ALQUILER*\n\nID: *${o.id}*\nGrupo: ${o.groupName || o.jid}\nComprador: @${num(o.buyer)} (${o.buyerName || '-'})\nPaquete: ${o.packLabel}\nTotal: *${api.rupiah(o.total)}*\n\nAceptar: *${p}accsewa ${o.id}*\nRechazar: *${p}tolaksewa ${o.id} <motivo>*`,
        mentions: [o.buyer]
      })
      return reply(`✅ Comprobante recibido. El pedido *${o.id}* espera confirmación del owner. El alquiler se activa automáticamente al confirmarse.`)
    }
  },

  {
    platform: 'whatsapp', name: 'batalsewa', category: 'store',
    desc: 'Cancelar tu pedido de alquiler: #batalsewa <id>',
    async run({ m, args, prefix: p, reply, isOwner }) {
      const id = String(args[0] || '').toUpperCase()
      if (!id) return reply(`Ejemplo: ${p}batalsewa SW1234`)
      const o = getOrder(id)
      if (!o) return reply('❌ Pedido no encontrado.')
      if (o.buyer !== m.sender && !isOwner) return reply('❌ Este pedido no es tuyo.')
      if (!['pending', 'paid_wait'].includes(o.status)) return reply(`El pedido no se puede cancelar (estado: ${o.status}).`)
      patch(id, (x) => { x.status = 'canceled'; x.closedAt = Date.now() })
      return reply(`🗑 Pedido *${id}* cancelado.${o.status === 'paid_wait' ? '\nSi ya transferiste, contacta al owner para la devolución.' : ''}`)
    }
  },

  {
    platform: 'whatsapp', name: 'accsewa', alias: ['terimasewa'], category: 'owner', owner: true,
    desc: 'Confirmar el pago y activar el alquiler: #accsewa <id>',
    async run({ sock, m, args, prefix: p, reply }) {
      const api = sw()
      const id = String(args[0] || '').toUpperCase()
      if (!id) return reply(`Ejemplo: ${p}accsewa SW1234  (ver la lista: ${p}ordersewa)`)
      const o = getOrder(id)
      if (!o) return reply('❌ Pedido no encontrado.')
      if (o.status === 'paid') return reply('✅ Este pedido ya fue confirmado antes.')
      if (['canceled', 'rejected'].includes(o.status)) return reply(`El pedido ya fue cerrado (${o.status}).`)
      // el owner puede aceptar incluso pedidos expired (el comprador pudo transferir tarde)
      const meta = await sock.groupMetadata(o.jid).catch(() => null)
      const name = meta?.subject || o.groupName || o.jid
      const { rec } = api.activate(o.jid, name, { permanent: o.permanent, days: o.days }, m.sender)
      patch(id, (x) => { x.status = 'paid'; x.paidAt = Date.now(); x.approvedBy = m.sender })
      const txt = api.successText(name, rec, o.permanent ? 'Permanente ♾️' : `${o.days} días`)
      await sock.sendMessage(o.jid, { text: `${txt}\n\n🧾 Pedido ${o.id} pagado (${api.rupiah(o.total)}). @${num(o.buyer)}`, mentions: [o.buyer] }).catch(() => {})
      return reply(`✅ Pedido *${o.id}* confirmado. El alquiler del grupo "${name}" está activo${o.permanent ? ' de forma permanente' : ' hasta ' + api.fmtDate(rec.expired)}.`)
    }
  },

  {
    platform: 'whatsapp', name: 'tolaksewa', category: 'owner', owner: true,
    desc: 'Rechazar un pedido de alquiler: #tolaksewa <id> [motivo]',
    async run({ sock, args, prefix: p, reply }) {
      const id = String(args[0] || '').toUpperCase()
      if (!id) return reply(`Ejemplo: ${p}tolaksewa SW1234 comprobante no válido`)
      const o = getOrder(id)
      if (!o) return reply('❌ Pedido no encontrado.')
      if (o.status === 'paid') return reply('El pedido ya está pagado, no se puede rechazar. Elimina el alquiler con #delsewa si hace falta.')
      const why = args.slice(1).join(' ').trim() || 'comprobante de pago no válido'
      patch(id, (x) => { x.status = 'rejected'; x.reason = why; x.closedAt = Date.now() })
      await sock.sendMessage(o.jid, { text: `❌ Pedido de alquiler *${o.id}* rechazado.\nMotivo: ${why}\n\nContacta al owner o crea un pedido nuevo con ${p}buysewa.`, mentions: [] }).catch(() => {})
      return reply(`🗑 Pedido *${o.id}* rechazado (${why}).`)
    }
  },

  {
    platform: 'whatsapp', name: 'ordersewa', alias: ['listorder'], category: 'owner', owner: true,
    desc: 'Lista de pedidos de alquiler pendientes',
    async run({ prefix: p, reply }) {
      const open = sweep().filter((o) => ['pending', 'paid_wait'].includes(o.status))
      if (!open.length) return reply('No hay pedidos pendientes.')
      open.sort((a, b) => (a.status === 'paid_wait' ? -1 : 1) - (b.status === 'paid_wait' ? -1 : 1))
      return reply(`*🧾 PEDIDOS DE ALQUILER (${open.length})*\n\n${open.map(orderLine).join('\n\n')}\n\nAceptar: ${p}accsewa <id>  •  Rechazar: ${p}tolaksewa <id> <motivo>`)
    }
  },

  {
    platform: 'whatsapp', name: 'setpayment', alias: ['setbayar'], category: 'owner', owner: true,
    desc: 'Configurar métodos de pago del alquiler: add/del/qris/kodeunik/ttl/catatan',
    async run({ m, text, prefix: p, reply }) {
      const raw = String(text || '').trim()
      const sub = raw.split(/\s+/)[0]?.toLowerCase() || ''
      const rest = raw.slice(sub.length).trim()
      const ms = methods()
      if (!sub || sub === 'list') {
        return reply(`*💳 PAGO DEL ALQUILER*\n\n${ms.length ? ms.map((x, i) => `${i + 1}. ${x.name} — ${x.number || '-'}${x.holder ? ' (a nombre de ' + x.holder + ')' : ''}`).join('\n') : '_Aún no hay métodos de pago._'}\n\nQRIS: ${fs.existsSync(QRIS) ? '✅ instalado' : '❌ no'}\nCódigo único: ${uniqueOn() ? 'ON' : 'OFF'} • Límite de pago: ${ttlMin()} minutos${note() ? '\nNota: ' + note() : ''}\n\n*Configurar:*\n${p}setpayment add DANA | 0812xxxx | Titular\n${p}setpayment del <nº>\n${p}setpayment qris  (envía/responde imagen QRIS)  •  ${p}setpayment qris off\n${p}setpayment kodeunik on|off\n${p}setpayment ttl <minutos>\n${p}setpayment catatan <texto>  (vacío = borrar)`)
      }
      if (sub === 'add' || sub === 'tambah') {
        const [name, number, holder] = rest.split('|').map((s) => s.trim())
        if (!name || !number) return reply(`Formato: ${p}setpayment add <nombre> | <número/cuenta> | <titular>\nEjemplo: ${p}setpayment add DANA | 081234567890 | Kureza`)
        config.set('sewaPayment', [...ms, { name, number, holder: holder || '' }])
        return reply(`✅ Método de pago *${name}* añadido (${ms.length + 1} en total).`)
      }
      if (['del', 'hapus', 'remove'].includes(sub)) {
        const i = Number(rest) - 1
        if (!ms[i]) return reply(`Ese número no existe. Ver la lista: ${p}setpayment`)
        const [gone] = ms.splice(i, 1)
        config.set('sewaPayment', ms)
        return reply(`🗑 Método de pago *${gone.name}* eliminado.`)
      }
      if (sub === 'qris') {
        if (/^(off|hapus|del)$/i.test(rest)) { try { fs.unlinkSync(QRIS) } catch {} return reply('🗑 QRIS eliminado.') }
        const img = m.isImage ? m : m.quoted?.type === 'imageMessage' ? m.quoted : null
        if (!img) return reply(`Envía la imagen QRIS con el caption ${p}setpayment qris, o responde a la imagen QRIS con este comando.`)
        fs.mkdirSync(DB, { recursive: true })
        fs.writeFileSync(QRIS, await img.download())
        return reply('✅ Imagen QRIS guardada. Se mostrará en cada pedido de alquiler.')
      }
      if (sub === 'kodeunik') {
        const v = /^(on|1|true|aktif)$/i.test(rest) ? true : /^(off|0|false|mati)$/i.test(rest) ? false : null
        if (v === null) return reply(`Ejemplo: ${p}setpayment kodeunik on`)
        config.set('sewaKodeUnik', v)
        return reply(`✅ Código único ${v ? 'ON (al total a pagar se suma 1–99 para identificarlo fácil)' : 'OFF'}.`)
      }
      if (sub === 'ttl') {
        const n = Number(rest)
        if (!n || n < 5) return reply(`Ejemplo: ${p}setpayment ttl 60  (minutos, mínimo 5)`)
        config.set('sewaOrderTtl', n)
        return reply(`✅ Límite de pago: ${n} minutos.`)
      }
      if (sub === 'catatan' || sub === 'note') {
        config.set('sewaPayNote', rest)
        return reply(rest ? '✅ Nota de pago guardada.' : '🗑 Nota de pago eliminada.')
      }
      return reply(`Comando no reconocido. Escribe ${p}setpayment para la ayuda.`)
    }
  }
]
