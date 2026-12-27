// .proteksi (resumen) | .antijudol | .antiphising | .anticustom | .antifake | .antikick | .antiadmin | .anticulik (owner)
// La lógica está en lib/group/protect.js (portada de reze).
import mod from '../../lib/group/moderation.js'
import protect from '../../lib/group/protect.js'

const TOGGLES = Object.keys(protect.FEATURES)
const ACTION_NAME = { delete: 'borrar mensaje', kick: 'borrar mensaje + expulsar' }
const FEATURE_ES = {
  antijudol: 'Borrar contenido de apuestas online / tragamonedas / lotería',
  antiphising: 'Borrar mensajes de phishing y enlaces sospechosos',
  anticustom: 'Borrar mensajes que coincidan con reglas creadas por el admin',
  antifake: 'Expulsar a miembros nuevos con códigos de país no permitidos',
  antikick: 'Recuperar a miembros expulsados sin permiso',
  antiadmin: 'Cancelar ascensos a admin sin permiso'
}
const DESC = {
  ...protect.FEATURES,
  ...FEATURE_ES,
  proteksi: 'Resumen de protecciones adicionales del grupo',
  anticulik: 'El bot sale solo si lo añaden sin permiso del owner (owner)'
}

export default {
  platform: 'whatsapp',
  name: 'proteksi',
  command: ['proteksi', ...TOGGLES, 'anticulik'],
  multi: true,
  category: 'group',
  group: true,
  desc: 'Protecciones adicionales del grupo',
  descs: DESC,
  init(sock) { protect.attach(sock) },

  async run({ sock, m, command, args, text, reply, isOwner, prefix, mess }) {
    if (command === 'anticulik') {
      if (!isOwner) return reply(mess.owner)
      const sub = String(args[0] || '').toLowerCase()
      if (sub === 'on' || sub === 'off') protect.setGlobal({ anticulik: sub === 'on' })
      return reply(`Anticulik: ${protect.getGlobal().anticulik ? 'activado' : 'desactivado'}\nEl bot saldrá automáticamente si lo añaden a un grupo alguien que no sea el owner.\nUsa ${prefix}anticulik on/off`)
    }

    const check = await mod.requireAdmin(sock, m, isOwner)
    if (check.error) return reply(`❌ ${check.error}`)
    const { botAdmin } = check
    const note = botAdmin ? '' : '\n\n⚠️ Haz admin al bot del grupo, si no las protecciones no funcionan.'
    const sub = String(args[0] || '').toLowerCase()

    if (command === 'proteksi') {
      const rows = TOGGLES.map((k) => `${protect.get(m.chat, k).on ? '🟢' : '⚪'} ${prefix}${k} — ${FEATURE_ES[k] || protect.FEATURES[k]}`)
      return reply(`*PROTECCIÓN DEL GRUPO*\n\n${rows.join('\n')}\n\nUsa ${prefix}<función> on/off. Para las funciones de texto añade kick: ${prefix}antijudol kick\nOtras protecciones: ${prefix}jaga${note}`)
    }

    const cfg = protect.get(m.chat, command)

    // ── anticustom: gestionar reglas ──
    if (command === 'anticustom' && ['add', 'tambah', 'list', 'del', 'hapus'].includes(sub)) {
      const rules = cfg.rules.slice()
      if (sub === 'list') {
        return reply(rules.length ? `*REGLAS ANTICUSTOM*\n\n${rules.map((r, i) => `${i + 1}. ${r.name} — ${r.type === 'regex' ? 'regex' : 'contiene'}: ${r.pattern}`).join('\n')}` : `Todavía no hay reglas.\nAñadir: ${prefix}anticustom add <nombre> = palabra o regex:patrón`)
      }
      if (sub === 'del' || sub === 'hapus') {
        const key = args.slice(1).join(' ').trim().toLowerCase()
        if (!key) return reply(`Escribe el nombre o número de la regla.\nEjemplo: ${prefix}anticustom del 1`)
        const idx = /^\d+$/.test(key) ? Number(key) - 1 : rules.findIndex((r) => r.name.toLowerCase() === key)
        if (idx < 0 || idx >= rules.length) return reply('Regla no encontrada.')
        const [gone] = rules.splice(idx, 1)
        protect.set(m.chat, 'anticustom', { rules })
        return reply(`✅ Regla "${gone.name}" eliminada.`)
      }
      const body = text.replace(/^\S+\s*/, '')
      const [rawName, ...rest] = body.split('=')
      const name = rawName.trim()
      const raw = rest.join('=').trim()
      if (!name || !raw) return reply(`Formato: ${prefix}anticustom add <nombre> = palabra1, palabra2\no: ${prefix}anticustom add <nombre> = regex:patrón`)
      if (rules.length >= 30) return reply('Máximo 30 reglas por grupo.')
      let added
      if (/^regex\s*:/i.test(raw)) {
        const pattern = raw.replace(/^regex\s*:/i, '').trim()
        try { new RegExp(pattern, 'i') } catch { return reply('❌ Regex no válida.') }
        added = [{ name, type: 'regex', pattern }]
      } else {
        const words = [...new Set(raw.split(',').map((w) => w.trim()).filter(Boolean))]
        if (!words.length) return reply('Escribe al menos una palabra.')
        added = words.map((w) => ({ name, type: 'contains', pattern: w }))
      }
      protect.set(m.chat, 'anticustom', { rules: [...rules, ...added] })
      return reply(`✅ ${added.length} regla(s) "${name}" añadida(s).\nActívala con ${prefix}anticustom on.${note}`)
    }

    // ── antifake: códigos de país ──
    if (command === 'antifake' && sub === 'allow') {
      if ((args[1] || '').toLowerCase() === 'reset') { protect.set(m.chat, 'antifake', { allow: ['62'] }); return reply('Códigos de país restablecidos a solo +62.') }
      const codes = args.slice(1).map((x) => x.replace(/\D/g, '')).filter(Boolean)
      if (!codes.length || codes.length > 10 || codes.some((c) => c.length > 4)) return reply(`Escribe los códigos de país (números, máx. 4 dígitos).\nEjemplo: ${prefix}antifake allow 62 60 65\nRestablecer: ${prefix}antifake allow reset`)
      const next = protect.set(m.chat, 'antifake', { allow: [...new Set(codes)] })
      return reply(`Códigos de país permitidos: ${next.allow.map((c) => '+' + c).join(', ')}`)
    }

    // ── on / off / kick / delete ──
    const isText = protect.TEXT_FEATURES.includes(command)
    if (sub === 'on' || sub === 'off') {
      protect.set(m.chat, command, { on: sub === 'on' })
      return reply(`✅ ${command} ${sub === 'on' ? 'activado' : 'desactivado'}.${note}`)
    }
    if (isText && (sub === 'kick' || sub === 'delete' || sub === 'remove')) {
      const action = sub === 'kick' ? 'kick' : 'delete'
      protect.set(m.chat, command, { on: true, action })
      return reply(`✅ ${command} activado, acción: ${ACTION_NAME[action]}.${note}`)
    }

    // estado
    const lines = [`${FEATURE_ES[command] || protect.FEATURES[command]}`, `Estado: ${cfg.on ? 'activado' : 'desactivado'}`]
    if (isText) lines.push(`Acción: ${ACTION_NAME[cfg.action] || cfg.action}`)
    if (command === 'antifake') lines.push(`Códigos de país permitidos: ${cfg.allow.map((c) => '+' + c).join(', ')}`)
    if (command === 'anticustom') lines.push(`Número de reglas: ${cfg.rules.length}`)
    const usage = [`${prefix}${command} on/off`]
    if (isText) usage.push(`${prefix}${command} kick  (borrar + expulsar)`, `${prefix}${command} delete  (solo borrar)`)
    if (command === 'antifake') usage.push(`${prefix}antifake allow 62 60`)
    if (command === 'anticustom') usage.push(`${prefix}anticustom add <nombre> = palabra1, palabra2`, `${prefix}anticustom list`, `${prefix}anticustom del <número>`)
    return reply(`${lines.join('\n')}\n\n${usage.join('\n')}${note}`)
  }
}
