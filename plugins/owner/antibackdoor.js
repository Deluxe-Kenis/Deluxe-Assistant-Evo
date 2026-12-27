// cr: Haimiya MD
/*
 * Plugin : antibackdoor — audit keamanan kode bot (khusus owner).
 * Pakai  : .antibackdoor            -> status
 *          .antibackdoor scan       -> pindai kode (eval, new Function, kode terenkripsi, obfuscation, dll)
 *          .antibackdoor diff       -> file yang berubah/baru/hilang dibanding baseline
 *          .antibackdoor baseline   -> anggap kode sekarang terpercaya (simpan baseline baru)
 *          .antibackdoor on|off     -> pemantau berkala + alert ke owner
 * Lihat lib/security.js untuk cara kerjanya.
 */
import sec from '../../lib/security.js'

const icon = { HIGH: '🔴', MED: '🟠', LOW: '🟡', INFO: '🔵' }

export default {
  platform: 'whatsapp',
  name: 'antibackdoor',
  alias: ['cekbackdoor', 'secscan'],
  category: 'owner',
  owner: true,
  desc: 'Audit keamanan kode (.antibackdoor scan|diff|baseline|on|off)',

  async run({ text, reply, prefix }) {
    const arg = text.trim().toLowerCase()
    const s = sec.settings()

    if (arg === 'scan') {
      const r = sec.scan()
      const c = { HIGH: 0, MED: 0, LOW: 0, INFO: 0 }
      r.findings.forEach((f) => c[f.sev]++)
      const shown = r.findings.filter((f) => f.sev !== 'INFO').slice(0, 15)
      const enc = r.encrypted.map((e) => `• ${e.file} — ${e.issues ? '⚠️ ' + e.issues + ' temuan' : 'bersih'}`).join('\n')
      return reply([
        `*ANTIBACKDOOR — HASIL SCAN*`,
        `${r.files} file • 🔴 ${c.HIGH} • 🟠 ${c.MED} • 🟡 ${c.LOW}`,
        '',
        shown.length ? shown.map((f) => `${icon[f.sev]} ${f.file}:${f.line}\n   ${f.msg}`).join('\n') : '✅ Tidak ada temuan berisiko.',
        r.findings.filter((f) => f.sev !== 'INFO').length > 15 ? `\n… dan ${r.findings.filter((f) => f.sev !== 'INFO').length - 15} lainnya` : '',
        enc ? `\n*Kode terenkripsi (dibuka & dipindai):*\n${enc}` : ''
      ].filter((x) => x !== '').join('\n'))
    }

    if (arg === 'diff') {
      const d = sec.diff()
      if (!d) return reply('Belum ada baseline. Ketik ' + prefix + 'antibackdoor baseline')
      if (d.clean) return reply(`✅ Tidak ada perubahan sejak baseline (${d.at}).`)
      const f = (a) => a.slice(0, 15).map((x) => '• ' + x).join('\n') + (a.length > 15 ? `\n… +${a.length - 15}` : '')
      return reply([`*PERUBAHAN SEJAK BASELINE* (${d.at})`, d.changed.length ? `\nBerubah (${d.changed.length}):\n${f(d.changed)}` : '', d.added.length ? `\nBaru (${d.added.length}):\n${f(d.added)}` : '', d.removed.length ? `\nHilang (${d.removed.length}):\n${f(d.removed)}` : ''].filter(Boolean).join('\n'))
    }

    if (arg === 'baseline') {
      const b = sec.saveBaseline()
      return reply(`✅ Baseline disimpan: ${Object.keys(b.files).length} file kode, ${b.owners.length} owner tambahan.\nPerubahan berikutnya akan diberi alert.`)
    }

    if (arg === 'on' || arg === 'off') {
      sec.setSettings({ on: arg === 'on' })
      return reply(`✅ Pemantau antibackdoor ${arg === 'on' ? 'aktif' : 'nonaktif'}. ${arg === 'on' ? 'Berlaku penuh setelah bot di-restart.' : 'Penjaga daftar owner tetap berjalan sampai restart.'}`)
    }

    const d = sec.diff()
    return reply([
      `*ANTIBACKDOOR* — pemantau: ${s.on ? '🟢 aktif' : '⚪ nonaktif'} (cek tiap ${s.interval}s)`,
      d ? (d.clean ? '• Integritas file: ✅ sesuai baseline' : `• Integritas file: ⚠️ ${d.changed.length} berubah, ${d.added.length} baru, ${d.removed.length} hilang`) : '• Baseline: belum ada',
      '• Penjaga owner: daftar owner tambahan dikunci',
      '',
      `${prefix}antibackdoor scan | diff | baseline | on | off`
    ].join('\n'))
  }
}
