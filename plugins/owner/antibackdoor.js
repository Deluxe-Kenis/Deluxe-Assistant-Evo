// cr: Haimiya MD
/*
 * Plugin : antibackdoor — auditoría de seguridad del código del bot (solo owner).
 * Uso    : #antibackdoor            -> estado
 *          #antibackdoor scan       -> analizar el código (eval, new Function, código cifrado, ofuscación, etc.)
 *          #antibackdoor diff       -> archivos cambiados/nuevos/eliminados respecto a la baseline
 *          #antibackdoor baseline   -> marcar el código actual como confiable (guardar nueva baseline)
 *          #antibackdoor on|off     -> vigilancia periódica + alerta al owner
 * Ver lib/security.js para saber cómo funciona.
 */
import sec from '../../lib/security.js'

const icon = { HIGH: '🔴', MED: '🟠', LOW: '🟡', INFO: '🔵' }

export default {
  platform: 'whatsapp',
  name: 'antibackdoor',
  alias: ['cekbackdoor', 'secscan'],
  category: 'owner',
  owner: true,
  desc: 'Auditoría de seguridad del código (#antibackdoor scan|diff|baseline|on|off)',

  async run({ text, reply, prefix }) {
    const arg = text.trim().toLowerCase()
    const s = sec.settings()

    if (arg === 'scan') {
      const r = sec.scan()
      const c = { HIGH: 0, MED: 0, LOW: 0, INFO: 0 }
      r.findings.forEach((f) => c[f.sev]++)
      const shown = r.findings.filter((f) => f.sev !== 'INFO').slice(0, 15)
      const enc = r.encrypted.map((e) => `• ${e.file} — ${e.issues ? '⚠️ ' + e.issues + ' hallazgos' : 'limpio'}`).join('\n')
      return reply([
        `*ANTIBACKDOOR — RESULTADO DEL ESCANEO*`,
        `${r.files} archivos • 🔴 ${c.HIGH} • 🟠 ${c.MED} • 🟡 ${c.LOW}`,
        '',
        shown.length ? shown.map((f) => `${icon[f.sev]} ${f.file}:${f.line}\n   ${f.msg}`).join('\n') : '✅ Sin hallazgos de riesgo.',
        r.findings.filter((f) => f.sev !== 'INFO').length > 15 ? `\n… y ${r.findings.filter((f) => f.sev !== 'INFO').length - 15} más` : '',
        enc ? `\n*Código cifrado (abierto y analizado):*\n${enc}` : ''
      ].filter((x) => x !== '').join('\n'))
    }

    if (arg === 'diff') {
      const d = sec.diff()
      if (!d) return reply('Aún no hay baseline. Escribe ' + prefix + 'antibackdoor baseline')
      if (d.clean) return reply(`✅ Sin cambios desde la baseline (${d.at}).`)
      const f = (a) => a.slice(0, 15).map((x) => '• ' + x).join('\n') + (a.length > 15 ? `\n… +${a.length - 15}` : '')
      return reply([`*CAMBIOS DESDE LA BASELINE* (${d.at})`, d.changed.length ? `\nCambiados (${d.changed.length}):\n${f(d.changed)}` : '', d.added.length ? `\nNuevos (${d.added.length}):\n${f(d.added)}` : '', d.removed.length ? `\nEliminados (${d.removed.length}):\n${f(d.removed)}` : ''].filter(Boolean).join('\n'))
    }

    if (arg === 'baseline') {
      const b = sec.saveBaseline()
      return reply(`✅ Baseline guardada: ${Object.keys(b.files).length} archivos de código, ${b.owners.length} owners adicionales.\nLos próximos cambios generarán alerta.`)
    }

    if (arg === 'on' || arg === 'off') {
      sec.setSettings({ on: arg === 'on' })
      return reply(`✅ Vigilancia antibackdoor ${arg === 'on' ? 'activa' : 'inactiva'}. ${arg === 'on' ? 'Se aplica del todo tras reiniciar el bot.' : 'El protector de la lista de owners sigue activo hasta reiniciar.'}`)
    }

    const d = sec.diff()
    return reply([
      `*ANTIBACKDOOR* — vigilancia: ${s.on ? '🟢 activa' : '⚪ inactiva'} (revisa cada ${s.interval}s)`,
      d ? (d.clean ? '• Integridad de archivos: ✅ igual a la baseline' : `• Integridad de archivos: ⚠️ ${d.changed.length} cambiados, ${d.added.length} nuevos, ${d.removed.length} eliminados`) : '• Baseline: aún no hay',
      '• Protector de owner: lista de owners adicionales bloqueada',
      '',
      `${prefix}antibackdoor scan | diff | baseline | on | off`
    ].join('\n'))
  }
}
