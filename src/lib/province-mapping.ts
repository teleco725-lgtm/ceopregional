// Mapeo de comunas a provincias de la Región de Valparaíso.
// Las 7 provincias y sus comunas según la división político-administrativa de Chile.

export const COMMUNE_TO_PROVINCE: Record<string, string> = {
  // Provincia de Valparaíso
  'Valparaíso': 'Valparaíso',
  'Viña del Mar': 'Valparaíso',
  'Concón': 'Valparaíso',
  'Quintero': 'Valparaíso',
  'Puchuncaví': 'Valparaíso',
  'Casablanca': 'Valparaíso',
  'Juan Fernández': 'Valparaíso',
  // Provincia de Marga-Marga
  'Quilpué': 'Marga-Marga',
  'Villa Alemana': 'Marga-Marga',
  'Limache': 'Marga-Marga',
  'Olmué': 'Marga-Marga',
  // Provincia de San Antonio
  'San Antonio': 'San Antonio',
  'Cartagena': 'San Antonio',
  'El Quisco': 'San Antonio',
  'El Tabo': 'San Antonio',
  'Algarrobo': 'San Antonio',
  'Santo Domingo': 'San Antonio',
  // Provincia de Petorca
  'Petorca': 'Petorca',
  'La Ligua': 'Petorca',
  'Cabildo': 'Petorca',
  'Zapallar': 'Petorca',
  'Papudo': 'Petorca',
  // Provincia de Los Andes
  'Los Andes': 'Los Andes',
  'San Esteban': 'Los Andes',
  'Calle Larga': 'Los Andes',
  'Rinconada': 'Los Andes',
  'Putaendo': 'Los Andes',
  'Santa María': 'Los Andes',
  'Llay-Llay': 'Los Andes',
  // Provincia de Quillota
  'Quillota': 'Quillota',
  'La Calera': 'Quillota',
  'Nogales': 'Quillota',
  'Hijuelas': 'Quillota',
  'La Cruz': 'Quillota',
  // Provincia de San Felipe de Aconcagua
  'San Felipe': 'San Felipe',
  'Panquehue': 'San Felipe',
  'Llaillay': 'San Felipe',
  'Catemu': 'San Felipe',
};

export function getProvince(commune: string): string {
  return COMMUNE_TO_PROVINCE[commune] ?? 'Valparaíso';
}

// TTL (Time-To-Live) por tipo de fuente.
// Operacionales (Bomberos/Carabineros): 4h — emergencias que se resuelven rápido.
// Boletines de Estado (SENAPRED/SHOA/CONAF/SEC): 12h — información oficial de mayor vigencia.
export const TTL_OPERATIVO_CRITICO_MS = 4 * 60 * 60 * 1000; // 4 horas
export const TTL_BOLETINES_ESTADO_MS = 12 * 60 * 60 * 1000; // 12 horas

const OPERATIONAL_SOURCES = new Set(['CBV2', 'CARABINEROS', 'GUARDIAMARINA', 'RADIOS', 'MUNI_DEMES']);
const BULLETIN_SOURCES = new Set(['SENAPRED', 'CONAF_COGRID', 'SHOA']);

export function getTTL(source: string): number {
  if (OPERATIONAL_SOURCES.has(source)) return TTL_OPERATIVO_CRITICO_MS;
  if (BULLETIN_SOURCES.has(source)) return TTL_BOLETINES_ESTADO_MS;
  return TTL_OPERATIVO_CRITICO_MS; // default: 4h
}

// Determina si una alerta sigue vigente según TTL + "de hoy"
export function isAlertVigente(source: string, createdAt: Date, ahora: Date = new Date()): { vigente: boolean; motivo: string } {
  const ttl = getTTL(source);
  const diffMs = ahora.getTime() - new Date(createdAt).getTime();
  const esDeHoy = new Date(createdAt).toDateString() === ahora.toDateString();

  if (!esDeHoy) {
    return {
      vigente: false,
      motivo: `Purgado: datos desactualizados desde ${new Date(createdAt).toLocaleDateString('es-CL')}. No corresponde al día de hoy.`,
    };
  }
  if (diffMs > ttl) {
    const horasTTL = ttl / (60 * 60 * 1000);
    return {
      vigente: false,
      motivo: `Purgado: excede umbral de vigencia de ${horasTTL}h para fuente ${source}. Han pasado ${(diffMs / (60 * 60 * 1000)).toFixed(1)}h.`,
    };
  }
  return {
    vigente: true,
    motivo: `✓ Vigente: alerta de hoy dentro del TTL de ${(ttl / (60 * 60 * 1000))}h para ${source}.`,
  };
}

export const PROVINCES = [
  'Valparaíso',
  'Marga-Marga',
  'San Antonio',
  'Petorca',
  'Los Andes',
  'Quillota',
  'San Felipe',
];
