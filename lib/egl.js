// Pasang libEGL otomatis saat start. Harus jadi import PERTAMA di index.js.
// root  : apt-get install biasa
// non-root : unduh .deb ke .egl/, ekstrak, lalu jalankan ulang node dengan LD_LIBRARY_PATH
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync, spawnSync } from 'node:child_process'

const PKGS = ['libegl1', 'libegl-mesa0', 'libgles2', 'libgl1-mesa-dri']
const DIR = path.resolve('.egl')
const ROOT = path.join(DIR, 'root')
const TRIPLET = process.arch === 'arm64' ? 'aarch64-linux-gnu' : 'x86_64-linux-gnu'
const LIBS = path.join(ROOT, 'usr/lib', TRIPLET)

const has = (dir) => ['libEGL.so.1', 'libGLESv2.so.2'].every((f) => fs.existsSync(path.join(dir, f)))
const run = (cmd, args) => execFileSync(cmd, args, { stdio: 'inherit', timeout: 10 * 60 * 1000, env: { ...process.env, DEBIAN_FRONTEND: 'noninteractive' } })

function installLocal() {
  for (const d of ['lists/partial', 'cache/partial', 'root']) fs.mkdirSync(path.join(DIR, d), { recursive: true })
  const opt = ['-o', `Dir::State::Lists=${DIR}/lists`, '-o', `Dir::Cache::Archives=${DIR}/cache`,
    '-o', `Dir::Cache::pkgcache=${DIR}/pkgcache.bin`, '-o', `Dir::Cache::srcpkgcache=${DIR}/srcpkgcache.bin`,
    '-o', 'Debug::NoLocking=1', '-o', 'APT::Sandbox::User=']
  run('apt-get', [...opt, 'update'])
  run('apt-get', [...opt, 'install', '-y', '--download-only', '--no-install-recommends', ...PKGS])
  for (const f of fs.readdirSync(`${DIR}/cache`).filter((f) => f.endsWith('.deb'))) run('dpkg-deb', ['-x', `${DIR}/cache/${f}`, ROOT])
  if (!has(LIBS)) throw new Error('libEGL tetap tidak ada setelah ekstrak')
}

function relaunch() {
  const env = {
    ...process.env,
    REZE_EGL: '1',
    LD_LIBRARY_PATH: [LIBS, path.join(ROOT, 'lib', TRIPLET), process.env.LD_LIBRARY_PATH].filter(Boolean).join(':'),
    LIBGL_DRIVERS_PATH: path.join(LIBS, 'dri'),
    __EGL_VENDOR_LIBRARY_DIRS: path.join(ROOT, 'usr/share/glvnd/egl_vendor.d'),
    EGL_PLATFORM: 'surfaceless',
    LIBGL_ALWAYS_SOFTWARE: '1'
  }
  const r = spawnSync(process.execPath, [...process.execArgv, ...process.argv.slice(1)], { stdio: 'inherit', env })
  process.exit(r.status ?? 1)
}

if (process.platform === 'linux' && !process.env.REZE_EGL && !has(`/usr/lib/${TRIPLET}`) && !has('/usr/lib')) {
  let local = has(LIBS)
  try {
    if (!local) {
      console.log('[egl] libEGL tidak ada, memasang otomatis...')
      if (process.getuid?.() === 0) {
        run('apt-get', ['update'])
        run('apt-get', ['install', '-y', ...PKGS])
      } else {
        installLocal()
        local = true
      }
    }
  } catch (e) {
    console.warn(`[egl] gagal pasang otomatis: ${e.message}. .amrender akan pakai jalur web.`)
  }
  if (local) relaunch()
}
