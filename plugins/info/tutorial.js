// cr: rzplus md saca
export default {
  name: 'tutorial', command: ['faq', 'carapakai'], category: 'info', emoji: '🎓', desc: 'Guía rápida para usar el bot', usage: '',
  run: async ({ prefix, reply }) => reply([
    '🎓 *GUÍA RÁPIDA*', '',
    '*1. Ver funciones*', `➥ ${prefix}menu → lista de categorías`, `➥ ${prefix}allmenu → todos los comandos`, `➥ ${prefix}carifitur <palabra> → buscar comandos`, `➥ ${prefix}cmd <comando> → detalle y ejemplos`, '',
    '*2. Juega y acumula dinero*', `➥ ${prefix}daily • ${prefix}hourly • ${prefix}weekly • ${prefix}work`, `➥ ${prefix}profile → nivel, saldo, ranking`, '',
    '*3. Descargar multimedia*', `➥ ${prefix}play <título> • ${prefix}tiktok <enlace> • ${prefix}ig <enlace>`, '',
    '*4. ¿Los botones no funcionan?*', '➥ Responde al mensaje del bot con el número/palabra del botón', '',
    '*5. Cambiar la apariencia*', `➥ ${prefix}setmenu (tipo de menú, owner)`
  ].join('\n'))
}
