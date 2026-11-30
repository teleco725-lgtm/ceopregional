// Tipos compartidos de alertas (espejo del mini-service alerts-service/types.ts)

export type AlertSourceKey =
  | 'SENAPRED'
  | 'CONAF_COGRID'
  | 'SHOA'
  | 'GUARDIAMARINA'
  | 'CBV2'
  | 'CARABINEROS'
  | 'RADIOS'
  | 'MUNI_DEMES';

export type AlertCategory =
  | 'INCENDIO'
  | 'MAREA'
  | 'SISMO'
  | 'ALUVION'
  | 'METEO'
  | 'TSUNAMI'
  | 'QUIMICO'
  | 'ANTHROPIC'
  | 'RESCATE'
  | 'OTRO';

export type AlertSeverity = 'INFO' | 'AVISO' | 'ALERTA' | 'EMERGENCIA' | 'CATASTROFE';
export type TideLevel = 'ALTA' | 'MEDIA' | 'BAJA';

export const SOURCE_LABELS: Record<AlertSourceKey, string> = {
  SENAPRED: 'SENAPRED',
  CONAF_COGRID: 'CONAF / COGRID',
  SHOA: 'SHOA (Mareas)',
  GUARDIAMARINA: 'Guardiamarina',
  CBV2: 'CBV2 (Bomberos Viña)',
  CARABINEROS: 'Carabineros',
  RADIOS: 'Radios comunitarias',
  MUNI_DEMES: 'Municipalidad Viña — Dirección de Emergencia y Seguridad',
};

export const SOURCE_META: Record<AlertSourceKey, { label: string; category: string; tone: string }> = {
  SENAPRED:       { label: 'SENAPRED',  category: 'official', tone: 'amber' },
  CONAF_COGRID:   { label: 'CONAF / COGRID', category: 'forest',  tone: 'green' },
  SHOA:           { label: 'SHOA',      category: 'maritime', tone: 'cyan' },
  GUARDIAMARINA:  { label: 'Guardiamarina', category: 'maritime', tone: 'teal' },
  CBV2:           { label: 'CBV2 Bomberos Viña', category: 'fire', tone: 'red' },
  CARABINEROS:    { label: 'Carabineros', category: 'police', tone: 'slate' },
  RADIOS:         { label: 'Radios comunitarias', category: 'radio', tone: 'violet' },
  MUNI_DEMES:     { label: 'Muni Viña — Dirección Emergencia y Seguridad', category: 'municipal', tone: 'orange' },
};

export const CATEGORY_LABELS: Record<AlertCategory, string> = {
  INCENDIO: 'Incendio forestal / estructural',
  MAREA: 'Marea / marejada',
  SISMO: 'Sismo',
  ALUVION: 'Aluvión / derrumbe',
  METEO: 'Meteorológico',
  TSUNAMI: 'Tsunami',
  QUIMICO: 'Químico / fuga',
  ANTHROPIC: 'Antrópico / civil',
  RESCATE: 'Rescate',
  OTRO: 'Otro',
};

export const CATEGORY_ICON: Record<AlertCategory, string> = {
  INCENDIO: 'flame',
  MAREA: 'waves',
  SISMO: 'activity',
  ALUVION: 'mountain',
  METEO: 'wind',
  TSUNAMI: 'siren',
  QUIMICO: 'biohazard',
  ANTHROPIC: 'users',
  RESCATE: 'life-buoy',
  OTRO: 'circle-alert',
};

export const SEVERITY_META: Record<AlertSeverity, { label: string; tone: string; weight: number }> = {
  INFO:        { label: 'Info',        tone: 'sky',     weight: 1 },
  AVISO:       { label: 'Aviso',      tone: 'yellow',  weight: 2 },
  ALERTA:      { label: 'Alerta',     tone: 'amber',   weight: 3 },
  EMERGENCIA:  { label: 'Emergencia', tone: 'orange',  weight: 4 },
  CATASTROFE:  { label: 'Catastrófico', tone: 'red',   weight: 5 },
};

// Cuerpos / instituciones que pueden participar en una Ficha de Registro de Operativo (Política SENAPRED)
export const FIB_BODIES = [
  'Municipalidad de Viña del Mar (DIMAO)',
  'SENAPRED Regional Valparaíso',
  'Carabineros de Chile',
  'PDI',
  'Cuerpo de Bomberos Viña del Mar (CBV2)',
  'SAMU / APS Salud',
  'Hospital Gustavo Fricke',
  'Directemar / Armada',
  'SHOA',
  'CONAF',
  'ESSCO (sanitario)',
  'CGE (eléctrica)',
  'Movistar / Entel (telecom)',
  'Ejército de Chile',
  'Ministerio de Educación',
  'SAG',
  'SERNANP (medio ambiente)',
  'Radio comunitaria',
] as const;

// Tipos de catástrofes para el mapa
export const DISASTER_TYPES = [
  { id: 'INCENDIO', label: 'Incendio', color: '#dc2626', icon: '🔥' },
  { id: 'MAREA', label: 'Marea / Marejada', color: '#0891b2', icon: '🌊' },
  { id: 'SISMO', label: 'Sismo', color: '#7c3aed', icon: '〰️' },
  { id: 'ALUVION', label: 'Aluvión / Derrumbe', color: '#92400e', icon: '⛰️' },
  { id: 'METEO', label: 'Meteorológico', color: '#0d9488', icon: '💨' },
  { id: 'TSUNAMI', label: 'Tsunami', color: '#1e40af', icon: '🌀' },
  { id: 'QUIMICO', label: 'Químico / Fuga', color: '#65a30d', icon: '☣️' },
  { id: 'ANTHROPIC', label: 'Antrópico', color: '#be185d', icon: '👥' },
  { id: 'RESCATE', label: 'Rescate', color: '#0284c7', icon: '🚑' },
  { id: 'OTRO', label: 'Otro', color: '#475569', icon: '📍' },
] as const;

// === Detección de alertas falsas vs verdaderas ===
export type VerificationStatus = 'verified' | 'unverified' | 'false';

export const VERIFICATION_META: Record<
  VerificationStatus,
  { label: string; short: string; tone: string; bgClass: string; textClass: string; icon: string; description: string }
> = {
  verified: {
    label: 'Verificada',
    short: 'Verificada',
    tone: 'emerald',
    bgClass: 'bg-emerald-500/15 border-emerald-400/40',
    textClass: 'text-emerald-700 dark:text-emerald-300',
    icon: 'badge-check',
    description: 'Alerta de fuente oficial verificada automáticamente',
  },
  unverified: {
    label: 'Sin verificar',
    short: 'Sin verificar',
    tone: 'amber',
    bgClass: 'bg-amber-500/15 border-amber-400/40',
    textClass: 'text-amber-700 dark:text-amber-300',
    icon: 'badge-alert',
    description: 'Pendiente de corroboración con fuente oficial',
  },
  false: {
    label: 'Falsa',
    short: 'Falsa',
    tone: 'red',
    bgClass: 'bg-red-500/15 border-red-400/40 line-through',
    textClass: 'text-red-700 dark:text-red-300',
    icon: 'badge-x',
    description: 'Descartada: no se corroboró con fuentes oficiales',
  },
};
