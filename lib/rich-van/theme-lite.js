// Tema warna kartu rich v4 (port ringkas lib/theme.js reze). Pilihan mengikuti config 'menuTheme' (.menutema).
import config from '../config.js'

// accent = gradien utama • glow = warna cahaya latar • deep = warna dasar kartu
const RICH = {
  reze: { name: 'Haimiya', accent: ['#ff416c', '#ff4b2b'], glow: ['#ff416c', '#ff4b2b', '#a855f7'], deep: '#16080b' },
  neon: { name: 'Neon', accent: ['#7c5cff', '#00d4ff'], glow: ['#7c5cff', '#00d4ff', '#ff5ecb'], deep: '#0d0a16' },
  crimson: { name: 'Crimson', accent: ['#d10a22', '#ff5a1f'], glow: ['#d10a22', '#ff5a1f', '#4a0010'], deep: '#050102' },
  sakura: { name: 'Sakura', accent: ['#ff8fb8', '#c084fc'], glow: ['#ff8fb8', '#c084fc', '#fda4af'], deep: '#160b14' },
  emerald: { name: 'Emerald', accent: ['#22c55e', '#2dd4bf'], glow: ['#22c55e', '#2dd4bf', '#a3e635'], deep: '#06130e' },
  sunset: { name: 'Sunset', accent: ['#ff7a45', '#ff3d81'], glow: ['#ff7a45', '#ff3d81', '#ffd200'], deep: '#160a0e' },
  ocean: { name: 'Ocean', accent: ['#00c6ff', '#0072ff'], glow: ['#00c6ff', '#0072ff', '#2dd4bf'], deep: '#06101a' },
  mono: { name: 'Mono', accent: ['#e5e7eb', '#9ca3af'], glow: ['#e5e7eb', '#6b7280', '#38bdf8'], deep: '#0a0a0c' }
}

const rich = () => {
  const k = String(config.get('menuTheme') || 'reze').toLowerCase()
  return { css: '', banner: '', ...(RICH[k] || RICH.neon) }
}
const unify = () => true // semua kartu pakai warna tema
const _exports = { rich, unify, RICH }

export default _exports
export { _exports as 'module.exports' }
