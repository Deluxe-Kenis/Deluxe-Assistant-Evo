// Cek syntax kode ESM tanpa menjalankannya (node --check)
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'

export default function syntaxError(code) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'reze-syn-'))
  const file = path.join(dir, 'cek.mjs')
  try {
    fs.writeFileSync(file, code)
    const r = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' })
    return r.status === 0 ? null : String(r.stderr).split('\n').slice(1, 6).join('\n')
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
}
