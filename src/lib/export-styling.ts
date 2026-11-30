// Colores profesionales usados en todos los exports.
// Paleta "Ciudad Jardín": teal (mar) + ámbar (sol). Sin azul/índigo.

export const MUNI_COLORS = {
  teal: '0D9488',        // teal-600 - primario
  tealDark: '0F766E',    // teal-700
  tealLight: '5EEAD4',   // teal-300
  amber: 'F59E0B',       // amber-500 - acento
  amberDark: 'B45309',   // amber-700
  amberLight: 'FDE68A',  // amber-200
  emerald: '10B981',     // emerald-500
  cyan: '06B6D4',        // cyan-500 (mares)
  orange: 'F97316',      // orange-500 (emergencia)
  red: 'DC2626',         // red-600 (catástrofe)
  slate: '475569',       // slate-600 (texto)
  slateLight: '94A3B8',  // slate-400
  cream: 'FFFBEB',       // amber-50 (fondo suave)
  mist: 'F0FDFA',        // teal-50
  white: 'FFFFFF',
  black: '0F2E2A',       // texto principal oscuro
};

// Severidad -> color
export const SEVERITY_COLORS: Record<string, string> = {
  INFO: MUNI_COLORS.cyan,
  AVISO: MUNI_COLORS.amberLight,
  ALERTA: MUNI_COLORS.amber,
  EMERGENCIA: MUNI_COLORS.orange,
  CATASTROFE: MUNI_COLORS.red,
};

// Tipo de catástrofe -> color
export const CATEGORY_COLORS: Record<string, string> = {
  INCENDIO: MUNI_COLORS.red,
  MAREA: MUNI_COLORS.cyan,
  SISMO: '7C3AED',
  ALUVION: '92400E',
  METEO: MUNI_COLORS.teal,
  TSUNAMI: '1E40AF',
  QUIMICO: '65A30D',
  ANTHROPIC: 'BE185D',
  RESCATE: '0284C7',
  OTRO: MUNI_COLORS.slate,
};

export const MUNI_GRADIENT = `${MUNI_COLORS.teal} -> ${MUNI_COLORS.amber}`;
