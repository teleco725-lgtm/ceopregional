import { db } from '@/lib/db';
import ZAI from 'z-ai-web-dev-sdk';

// Recopila todos los datos necesarios para los informes (Excel/Word/PPTX/PDF)
export interface ReportData {
  fecha: string;
  periodo: string;
  stats: {
    total: number;
    activas24h: number;
    altaSeveridad: number;
    fichasCount: number;
    fichasAbiertas: number;
    lastAlertAt: string | null;
    bySource: { source: string; count: number }[];
    byCategory: { category: string; count: number }[];
    bySeverity: { severity: string; count: number }[];
    byStatus: { status: string; count: number }[];
    byTide: { tideLevel: string; count: number }[];
    byCommune: { commune: string; count: number }[];
  };
  alertasRecientes: any[];
  fichas: any[];
  compliance: any[];
  fuentes: any[];
}

export async function gatherReportData(): Promise<ReportData> {
  const total = await db.alert.count();
  const bySource = await db.alert.groupBy({ by: ['source'], _count: true, orderBy: { _count: { source: 'desc' } } });
  const byCategory = await db.alert.groupBy({ by: ['category'], _count: true });
  const bySeverity = await db.alert.groupBy({ by: ['severity'], _count: true });
  const byStatus = await db.alert.groupBy({ by: ['status'], _count: true });
  const byTide = await db.alert.groupBy({ by: ['tideLevel'], _count: true, where: { tideLevel: { not: null } } });
  const byCommune = await db.alert.groupBy({ by: ['commune'], _count: true, orderBy: { _count: { commune: 'desc' } } });

  const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const activas24h = await db.alert.count({
    where: { createdAt: { gte: since24h }, status: { in: ['ACTIVA', 'EN_CURSO'] } },
  });
  const altaSeveridad = await db.alert.count({
    where: { severity: { in: ['EMERGENCIA', 'CATASTROFE'] } },
  });
  const fichasCount = await db.fibFicha.count();
  const fichasAbiertas = await db.fibFicha.count({ where: { status: 'ABIERTA' } });
  const lastAlertAt = (await db.alert.findFirst({ orderBy: { createdAt: 'desc' }, select: { createdAt: true } }))?.createdAt ?? null;

  const alertasRecientes = await db.alert.findMany({ orderBy: { createdAt: 'desc' }, take: 50 });
  const fichas = await db.fibFicha.findMany({ orderBy: { createdAt: 'desc' }, take: 100, include: { alert: { select: { title: true, source: true, category: true } } } });
  const compliance = await db.complianceItem.findMany({ orderBy: { law: 'asc' } });
  const fuentes = await db.alertSource.findMany();

  const now = new Date();
  const periodo = `${now.toLocaleDateString('es-CL', { month: 'long', year: 'numeric' })}`;

  return {
    fecha: now.toLocaleDateString('es-CL', { day: '2-digit', month: 'long', year: 'numeric' }),
    periodo,
    stats: {
      total, activas24h, altaSeveridad, fichasCount, fichasAbiertas, lastAlertAt,
      bySource: bySource.map((s) => ({ source: s.source, count: s._count })),
      byCategory: byCategory.map((s) => ({ category: s.category, count: s._count })),
      bySeverity: bySeverity.map((s) => ({ severity: s.severity, count: s._count })),
      byStatus: byStatus.map((s) => ({ status: s.status, count: s._count })),
      byTide: byTide.map((s) => ({ tideLevel: s.tideLevel, count: s._count })),
      byCommune: byCommune.map((s) => ({ commune: s.commune, count: s._count })),
    },
    alertasRecientes,
    fichas,
    compliance,
    fuentes,
  };
}

// Genera texto humanizado con el LLM. Tono: experto en análisis de datos y
// ciencias jurídicas, pero cercano y fácil de entender. Bajo tecnicismo.
export async function generateReportNarrative(data: ReportData): Promise<{
  resumen: string;
  analisisFuentes: string;
  analisisCategorias: string;
  mareas: string;
  cumplimiento: string;
  conclusiones: string;
}> {
  let zai;
  try {
    zai = await ZAI.create();
  } catch {
    return fallbackNarrative(data);
  }

  const contexto = buildContext(data);

  const systemPrompt = `Eres un experto en análisis de datos y en ciencias jurídicas, con amplia experiencia en gestión de emergencias y protección civil en Chile. Escribes informes para autoridades municipales y ciudadanía de Viña del Mar.

REGLAS DE ESCRITURA (MUY IMPORTANTES):
- Tono humano, cercano y profesional. Como un buen analista que explica claro, no como una máquina.
- Bajo tecnicismo: explica las cosas de forma que cualquier persona entendida las siga sin esfuerzo. Si usas un término técnico, aclaralo brevemente.
- Nada de frases hechas de IA como "en conclusión", "cabe destacar", "es importante señalar", "en el mundo actual", etc. Escribí como un profesional real redacta un informe.
- Oraciones cortas y directas. Párrafos de 3-5 líneas máximo.
- Usá números concretos de los datos que te paso.
- Conectá los hallazgos con el marco legal chileno cuando corresponda (SENAPRED/Ley 21.364, Ley 19.628 de datos, Ley 21.663 de ciberseguridad).
- No inventes datos que no te di. Si algo no aplica, simplemente no lo menciones.
- Escribí en español de Chile.`;

  const prompts = {
    resumen: `${contexto}\n\nRedactá el "Resumen ejecutivo" del informe (máximo 250 palabras). Empezá con una frase directa sobre el estado general del monitoreo. Mencioná las cifras más relevantes (total, activas, alta severidad, fichas de registro de operativo). Cerrá con lo que más preocupa. Sin viñetas, prosa fluida.`,
    analisisFuentes: `${contexto}\n\nRedactá la sección "Alertas por fuente emisora" (máximo 200 palabras). Explicá cuáles fuentes emiten más y por qué tiene sentido (ej: CONAF/COGRID detecta cada foco de calor satelital, CBV2 despacha a incidentes urbanos). Mencioná los números concretos. Tono claro, sin tecnicismo.`,
    analisisCategorias: `${contexto}\n\nRedactá "Tipos de eventos monitoreados" (máximo 200 palabras). Explicá los tipos de catástrofe más frecuentes y por qué. Conectá con el territorio: Viña del Mar tiene costa (mares, anegamiento), quebradas (aluviones), cerros (incendios forestales). Números concretos.`,
    mareas: `${contexto}\n\nRedactá "Mareas y costa" (máximo 180 palabras). Explicá los niveles de marea ALTA/MEDIA/BAJA reportados por SHOA. Por qué la marea alta preocupa en Viña (Caleta Abarca, Reñaca, Concón). Mencioná números. Sin tecnicismo, claro para ciudadano.`,
    cumplimiento: `${contexto}\n\nRedactá "Marco legal y cumplimiento" (máximo 200 palabras). Mencioná Ley 21.364 (SENAPRED), Ley 19.628 (datos personales de víctimas), Ley 21.663 (ciberseguridad, servicios esenciales), DS 140 (reglamento SENAPRED), fichas de registro de operativo obligatorias. Explicá por qué este sistema las respeta. Tono jurídico pero claro.`,
    conclusiones: `${contexto}\n\nRedactá "Conclusiones y próximos pasos" (máximo 200 palabras). 2-3 conclusiones directas sobre el estado del sistema. 2-3 recomendaciones accionables para la municipalidad. Sin viñetas, prosa.`,
  };

  const sections = {} as any;
  const labels = ['resumen', 'analisisFuentes', 'analisisCategorias', 'mareas', 'cumplimiento', 'conclusiones'] as const;

  for (const key of labels) {
    try {
      const completion = await zai.chat.completions.create({
        messages: [
          { role: 'assistant', content: systemPrompt },
          { role: 'user', content: prompts[key] },
        ],
        thinking: { type: 'disabled' },
      });
      sections[key] = (completion.choices[0]?.message?.content ?? '').trim();
    } catch {
      sections[key] = '';
    }
  }

  // Si alguna sección quedó vacía, usar fallback
  const fb = fallbackNarrative(data);
  for (const key of labels) {
    if (!sections[key]) sections[key] = (fb as any)[key];
  }

  return sections;
}

function buildContext(data: ReportData): string {
  const s = data.stats;
  const topSource = s.bySource.slice(0, 4).map((x) => `${x.source}=${x.count}`).join(', ');
  const topCat = s.byCategory.slice(0, 4).map((x) => `${x.category}=${x.count}`).join(', ');
  const tides = s.byTide.map((x) => `${x.tideLevel}=${x.count}`).join(', ');
  const topCommunes = s.byCommune.slice(0, 5).map((x) => `${x.commune}=${x.count}`).join(', ');
  return `DATOS DEL SISTEMA COEP VIÑA DEL MAR (fecha: ${data.fecha}):
- Total de alertas registradas: ${s.total}
- Activas últimas 24h: ${s.activas24h}
- Alta severidad (Emergencia/Catástrofe): ${s.altaSeveridad}
- Fichas de Registro de Operativo registradas: ${s.fichasCount} (abiertas: ${s.fichasAbiertas})
- Top fuentes: ${topSource}
- Top categorías: ${topCat}
- Mareas SHOA: ${tides || 'sin datos'}
- Top comunas: ${topCommunes}
- Ítems de cumplimiento legal cargados: ${data.compliance.length}`;
}

function fallbackNarrative(data: ReportData) {
  const s = data.stats;
  return {
    resumen: `Durante el período ${data.periodo}, el Centro de Operaciones de Emergencias de Viña del Mar registró ${s.total} alertas de las fuentes oficiales y ciudadanas monitoreadas. De estas, ${s.activas24h} se mantienen activas en las últimas 24 horas y ${s.altaSeveridad} corresponden a emergencias o eventos catastróficos. Se han levantado ${s.fichasCount} fichas de registro de operativo conforme al procedimiento del SENAPRED. Lo que más preocupa es la concentración de eventos de alta severidad, que exige coordinación inmediata con los cuerpos de primera respuesta.`,
    analisisFuentes: `Las fuentes con mayor número de alertas reflejan su naturaleza operativa. CONAF/COGRID, que detecta focos de calor por satélite, suele encabezar el listado porque registra cada anomalía térmica. Le siguen CBV2 (Bomberos de Viña del Mar) con despachos a incidentes urbanos y Carabineros con novedades de vialidad y orden público. SHOA aporta los reportes de marea y Guardiamarina las operaciones costeras. Los reportes de radios comunitarias suman información ciudadana que se verifica antes de oficializar.`,
    analisisCategorias: `Los tipos de evento más frecuentes se conectan con la geografía de Viña del Mar. Los incendios forestales aparecen en los cerros (Reñaca Alto, Achupallas, Miraflores). Las marejadas y anegamientos en la costa (Caleta Abarca, Reñaca, Concón). Los aluviones en quebradas. Los eventos antrópicos (accidentes, fuga de gas) en zonas urbanas. Esta distribución ayuda a focalizar la prevención y la respuesta según el territorio.`,
    mareas: `SHOA reporta mareas clasificadas en alta, media y baja. La marea alta preocupa en Viña del Mar porque puede anegar sectores costeros bajos como Caleta Abarca, Reñaca playa y la zona de Concón. Cuando SHOA emite alerta de marea alta, la Dirección de Emergencia y Seguridad restringe el tránsito costero y coordina con Directemar la vigilancia de caletas de pescadores. Las mareas media y baja no representan riesgo inmediato pero se monitorean para tener contexto.`,
    cumplimiento: `El sistema se enmarca en la Ley 21.364, que crea el SENAPRED y el Sistema Nacional de Prevención y Respuesta ante Desastres, y en su reglamento (DS 140). Las fichas de registro de operativo son el registro obligatorio de cada emergencia declarada y acreditán la coordinación con los cuerpos involucrados. La Ley 19.628 protege los datos personales de víctimas y damnificados: el acceso está restringido al personal autorizado del COEP. La Ley 21.663, marco nacional de ciberseguridad, aplica porque este sistema es un servicio de importancia vital para la gestión de emergencias.`,
    conclusiones: `El monitoreo muestra un volumen sostenido de alertas que exige mantener el sistema operativo en forma permanente. La concentración de eventos de alta severidad requiere protocolos de respuesta inmediata y coordinación con Bomberos, Carabineros, SAMU y la Dirección de Emergencia y Seguridad municipal. Se recomienda fortalecer la verificación de alertas de radios comunitarias para reducir falsos positivos, completar las fichas de registro de operativo pendientes y reforzar la difusión de alertas de marea alta a la ciudadanía costera.`,
  };
}
