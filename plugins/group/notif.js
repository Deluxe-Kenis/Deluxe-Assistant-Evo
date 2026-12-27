// Horarios y notificaciones (portado de reze). La lógica está en lib/group/notif.js.
//   Grupo : .notifsholat  .notifopen  .notifclose  .notifpromote  .notifdemote  .notifultah  .ultah
//   Todos los chats: .notifmakan  .notiftidur  .setultah  .autosholat (owner)
import mod from '../../lib/group/moderation.js'
import notif from '../../lib/group/notif.js'

const init = (sock) => { notif.attach(sock); notif.startScheduler() }
const onoff = (v) => (v ? '🟢 activado' : '⚪ desactivado')

const TOGGLES = {
  notifopen: { key: 'open', label: 'Aviso de grupo abierto' },
  notifopengroup: { key: 'open', label: 'Aviso de grupo abierto' },
  notifclose: { key: 'close', label: 'Aviso de grupo cerrado' },
  notifclosegroup: { key: 'close', label: 'Aviso de grupo cerrado' },
  notifpromote: { key: 'promote', label: 'Aviso de miembro hecho admin' },
  notifdemote: { key: 'demote', label: 'Aviso de admin degradado' },
  notifultah: { key: 'ultah', label: 'Felicitación automática de cumpleaños (07:00 WIB)' }
}

// ── plugin 1: solo grupos ──
const groupPlugin = {
  platform: 'whatsapp',
  name: 'notifsholat',
  command: ['notifsholat', 'notifsolat', ...Object.keys(TOGGLES), 'ultah', 'ulangtahun', 'birthday'],
  multi: true,
  hidden: ['notifsolat', 'notifopengroup', 'notifclosegroup', 'ulangtahun', 'birthday'],
  category: 'group',
  group: true,
  desc: 'Avisos y horarios del grupo',
  descs: {
    notifsholat: 'Aviso de adhan en este grupo (on/off)',
    notifopen: 'Anunciar cuando se abre el grupo (on/off)',
    notifclose: 'Anunciar cuando se cierra el grupo (on/off)',
    notifpromote: 'Anunciar cuando alguien pasa a ser admin (on/off)',
    notifdemote: 'Anunciar cuando se quita un admin (on/off)',
    notifultah: 'Felicitación automática de cumpleaños de los miembros (on/off)',
    ultah: 'Lista de cumpleaños próximos de los miembros'
  },
  init,

  async run({ sock, m, command, args, reply, isOwner, prefix }) {
    if (['ultah', 'ulangtahun', 'birthday'].includes(command)) {
      const meta = await sock.groupMetadata(m.chat).catch(() => null)
      if (!meta) return reply('❌ No se pudieron obtener los datos del grupo.')
      const nums = meta.participants.flatMap((p) => [p.id, p.lid, p.phoneNumber]).filter(Boolean).map(notif.num)
      const rows = notif.upcoming([...new Set(nums)], 10)
      if (!rows.length) return reply(`Todavía ningún miembro ha guardado su cumpleaños.\nGuarda el tuyo: ${prefix}setultah 17-08`)
      const BULAN = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
      const lines = rows.map((r) => `${r.left === 0 ? '🎂' : '•'} @${r.n} — ${r.d} ${BULAN[r.m - 1]}${r.y ? ` • ${r.year - r.y} años` : ''} ${r.left === 0 ? '*¡HOY!*' : `(en ${r.left} días)`}`)
      return sock.sendMessage(m.chat, { text: `🎂 *CUMPLEAÑOS PRÓXIMOS*\n\n${lines.join('\n')}`, mentions: rows.map((r) => `${r.n}@s.whatsapp.net`) }, { quoted: m.msg })
    }

    const check = await mod.requireAdmin(sock, m, isOwner)
    if (check.error) return reply(`❌ ${check.error}`)
    const sub = String(args[0] || '').toLowerCase()

    if (command === 'notifsholat' || command === 'notifsolat') {
      const cfg = notif.load().sholat
      if (sub === 'on' || sub === 'off') {
        notif.setGroup(m.chat, { sholat: sub === 'on' })
        return reply(`✅ Aviso de oración del grupo ${sub === 'on' ? 'activado' : 'desactivado'}.${cfg.on ? '' : '\n\n⚠️ La función global sigue apagada. El owner debe activarla con ' + prefix + 'autosholat on.'}`)
      }
      return reply(`*AVISO DE ORACIÓN*\nGlobal (owner): ${onoff(cfg.on)}\nEste grupo: ${onoff(notif.sholatEnabled(m.chat))}\nCiudad: ${cfg.city.nama}\n\n${prefix}notifsholat on/off\nEl bot envía audio del adhan e imagen al llegar la hora de oración.`)
    }

    const t = TOGGLES[command]
    const cur = !!notif.gcfg(m.chat)[t.key]
    if (sub === 'on' || sub === 'off') {
      notif.setGroup(m.chat, { [t.key]: sub === 'on' })
      return reply(`✅ ${t.label}: ${sub === 'on' ? 'activado' : 'desactivado'}.`)
    }
    return reply(`*${t.label.toUpperCase()}*\nEstado: ${onoff(cur)}\n\n${prefix}${command} on/off`)
  }
}

// ── plugin 2: puede usarse en grupo o en chat privado ──
function reminderPlugin() {
  const kinds = { notifmakan: { kind: 'makan', name: 'COMIDA' }, notiftidur: { kind: 'tidur', name: 'DORMIR' } }
  return {
    platform: 'whatsapp',
    name: 'notifmakan',
    command: ['notifmakan', 'jadwalmakan', 'notiftidur', 'jadwaltidur', 'setultah', 'ultahku', 'autosholat'],
    multi: true,
    hidden: ['jadwalmakan', 'jadwaltidur', 'ultahku'],
    category: 'group',
    desc: 'Recordatorios y cumpleaños',
    descs: {
      notifmakan: 'Recordatorio de comida (#notifmakan on 07.00,12.00 [menú])',
      notiftidur: 'Recordatorio de dormir (#notiftidur on 22.00)',
      setultah: 'Guardar tu cumpleaños (#setultah 17-08 o hapus)',
      autosholat: 'Configurar el aviso global de oración (owner)'
    },
    init,

    async run({ sock, m, command, args, text, reply, isOwner, prefix, mess }) {
      // ── autosholat (owner) ──
      if (command === 'autosholat') {
        if (!isOwner) return reply(mess.owner)
        const cfg = notif.load().sholat
        const sub = String(args[0] || '').toLowerCase()
        if (sub === 'on' || sub === 'off') { cfg.on = sub === 'on'; notif.save(); return reply(`✅ Aviso global de oración ${cfg.on ? 'activado' : 'desactivado'}.`) }
        if (sub === 'audio') { cfg.audio = String(args[1]).toLowerCase() !== 'off'; notif.save(); return reply(`✅ Audio del adhan ${cfg.audio ? 'activado' : 'desactivado'}.`) }
        if (sub === 'tutup') {
          const v = String(args[1] || '').toLowerCase()
          if (v === 'off') cfg.close = false
          else if (v === 'on') { cfg.close = true; const mnt = parseInt(args[2], 10); if (mnt >= 1 && mnt <= 60) cfg.minutes = mnt }
          else return reply(`Usa ${prefix}autosholat tutup on 5 (minutos, 1–60) o off`)
          notif.save()
          return reply(cfg.close ? `✅ El grupo se cierra ${cfg.minutes} minutos en las 5 oraciones (solo grupos donde el bot es admin).` : '✅ El grupo ya no se cierra durante las oraciones.')
        }
        if (sub === 'kota') {
          const q = args.slice(1).join(' ').trim()
          if (!q) return reply(`Escribe el nombre de la ciudad.\nEjemplo: ${prefix}autosholat kota bandung`)
          let found
          try { found = await notif.searchCity(q) } catch (e) { return reply(`❌ No se pudo buscar la ciudad: ${e.message}`) }
          if (!found.length) return reply('❌ Ciudad no encontrada.')
          cfg.city = { id: String(found[0].id), nama: found[0].lokasi }
          notif.save()
          return reply(`✅ Ciudad configurada: *${cfg.city.nama}*.${found.length > 1 ? `\nOtros resultados: ${found.slice(1, 5).map((x) => x.lokasi).join(', ')}` : ''}`)
        }
        if (sub === 'cek') {
          const s = await notif.todaySchedule(true)
          if (!s) return reply('❌ No se pudo obtener el horario de la API (inténtalo más tarde).')
          return reply(`*HORARIO DE ORACIÓN* — ${cfg.city.nama}\n${s.date} (zona ${s.tz})\n\n${Object.entries(s.times).map(([k, v]) => `${k.padEnd(8)} ${v}`).join('\n')}`)
        }
        return reply(`*AUTO ORACIÓN (global)*\nEstado: ${onoff(cfg.on)}\nCiudad: ${cfg.city.nama}\nAudio del adhan: ${onoff(cfg.audio)}\nCerrar grupo en oración: ${cfg.close ? `🟢 ${cfg.minutes} minutos` : '⚪ desactivado'}\n\n${prefix}autosholat on/off\n${prefix}autosholat kota <nombre>\n${prefix}autosholat audio on/off\n${prefix}autosholat tutup on 5 / off\n${prefix}autosholat cek\n\nCada grupo puede desactivarlo con ${prefix}notifsholat off.`)
      }

      // ── setultah ──
      if (command === 'setultah' || command === 'ultahku') {
        const raw = args.join(' ').trim().toLowerCase()
        if (['hapus', 'reset'].includes(raw)) return reply(notif.delBirthday(m.sender) ? 'Tu fecha de cumpleaños ha sido eliminada.' : 'Todavía no has guardado tu fecha de cumpleaños.')
        const mt = raw.match(/^(\d{1,2})[-/. ](\d{1,2})(?:[-/. ](\d{4}))?$/)
        const d = mt && Number(mt[1]), mo = mt && Number(mt[2]), y = mt && mt[3] ? Number(mt[3]) : undefined
        const probe = mt && new Date(Date.UTC(2000, mo - 1, d))
        if (!mt || probe.getUTCMonth() !== mo - 1 || probe.getUTCDate() !== d || (y && (y < 1930 || y > new Date().getFullYear()))) return reply(`Formato: ${prefix}setultah <día-mes[-año]>\nEjemplo: ${prefix}setultah 17-08 o ${prefix}setultah 17-08-2002\nEliminar: ${prefix}setultah hapus`)
        notif.setBirthday(m.sender, d, mo, y)
        return reply(`🎂 Guardado: ${d}/${mo}${y ? `/${y}` : ''}. Los miembros del grupo pueden verlo con ${prefix}ultah.`)
      }

      // ── notifmakan / notiftidur ──
      const k = kinds[command === 'jadwalmakan' ? 'notifmakan' : command === 'jadwaltidur' ? 'notiftidur' : command]
      const sub = String(args[0] || '').toLowerCase()
      const cur = notif.getReminder(k.kind, m.chat, m.sender)
      const list = (r) => r.times.map((x) => `${x} WIB${k.kind === 'makan' ? ` (${notif.mealLabel(x)})` : ''}`).join(', ')
      if (!['on', 'off', 'edit'].includes(sub)) {
        return reply(`*RECORDATORIO DE ${k.name}*\nEstado: ${cur ? onoff(cur.on) : '○ sin configurar'}${cur ? `\nHorario: ${list(cur)}${cur.menu ? `\nMenú: ${cur.menu}` : ''}` : ''}\n\n${prefix}${command} on ${k.kind === 'makan' ? '07.00,12.00,19.00 [menú]' : '22.00'}\n${prefix}${command} edit <hora,hora>\n${prefix}${command} off\n\nLas horas pueden usar punto o dos puntos, sepáralas con coma. El recordatorio se envía a este chat cada día y te etiqueta.`)
      }
      if (sub === 'off') {
        if (!cur) return reply(`❌ No hay recordatorio de ${k.kind} en este chat.`)
        notif.setReminder(k.kind, m.chat, m.sender, { on: false })
        return reply(`✅ Recordatorio de ${k.kind} desactivado.`)
      }
      if (sub === 'on' && cur && args.length === 1) {
        notif.setReminder(k.kind, m.chat, m.sender, { on: true })
        return reply(`✅ Recordatorio de ${k.kind} activado de nuevo: ${list(cur)}`)
      }
      if (sub === 'edit' && !cur) return reply(`❌ No hay recordatorio de ${k.kind}. Créalo primero: ${prefix}${command} on 22.00`)
      const times = notif.parseTimes(args[1])
      if (!times.length) return reply(`❌ Formato de hora incorrecto. Ejemplo: ${prefix}${command} ${sub} ${k.kind === 'makan' ? '07.00,12.30,19.00' : '22.00'}`)
      if (times.length > 8) return reply('❌ Máximo 8 horas por recordatorio.')
      const menu = k.kind === 'makan' ? (args.slice(2).join(' ').trim() || (sub === 'edit' ? cur.menu : '')) : ''
      const r = notif.setReminder(k.kind, m.chat, m.sender, { times, menu, on: true, last: '' })
      return reply(`✅ Recordatorio de ${k.kind} ${sub === 'edit' ? 'actualizado' : 'activado'}.\nHorario: ${list(r)}${r.menu ? `\nMenú: ${r.menu}` : ''}`)
    }
  }
}

export default [groupPlugin, reminderPlugin()]
