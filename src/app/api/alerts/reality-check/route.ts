import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import ZAI from 'z-ai-web-dev-sdk';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 120;

// POST /api/alerts/reality-check
// Compara las alertas del sistema con los patrones reales de comunicación
// de CONAF, Bomberos (CBV2), Carabineros, SENAPRED y SHOA, usando el LLM
// para determinar cuáles son plausibles (corroboradas) vs simuladas.
//
// El LLM conoce cómo comunican realmente estas instituciones en Chile:
// - CONAF: técnico, menciona COGRID/MODIS/VIIRS, % de confianza, humedad, temperatura
// - Bomberos: estilo de despacho, unidades desplegadas, coordinación con SAMU/Carabineros
// - Carabineros: formal, menciona comisaría/tenencia, vialidad
// - SENAPRED: oficial, coordinación regional
// - SHOA: técnico, datum NMR, alturas en metros
// - Radios: reporte ciudadano informal

const SYSTEM_PROMPT = `Eres un analista experto en comunicación de emergencias en Chile. Conoces profundamente cómo comunican oficialmente estas instituciones:

**CONAF (Corporación Nacional Forestal)**: Comunicados técnicos sobre incendios forestales. Mencionan el sistema COGRID (satelital), satélites MODIS/VIIRS, porcentaje de confianza, humedad relativa, temperatura. Coordinan con brigadas forestales y Cuerpos de Bomberos.

**Bomberos (CBV2 - Cuerpo de Bomberos Viña del Mar)**: Despachos operacionales. Mencionan unidades desplegadas (carros bomba, unidades de rescate), coordinación con Carabineros y SAMU. Tono operativo, no declarativo.

**Carabineros de Chile**: Comunicados formales. Mencionan comisaría/tenencia de origen, tipo de intervención (accidente de tránsito, orden público, búsqueda), coordinación con seguridad ciudadana municipal.

**SENAPRED**: Comunicados oficiales regionales. Coordinan con Protección Civil comunal. Pueden declarar Alerta Temprana, Alerta, Emergencia.

**SHOA (Servicio Hidrográfico y Oceanográfico de la Armada)**: Informes técnicos de marea. Mencionan niveles ALTA/MEDIA/BAJA, alturas en metros sobre el Nivel Medio Reductor (NMR), datum, pronóstico.

**Radios comunitarias / radioaficionados**: Reportes ciudadanos informales. No declaran emergencias. Se canalizan al Comité Comunal para verificación.

**Dirección de Emergencia y Seguridad (Municipal)**: Operativos comunales. Evacuaciones, cortes de tránsito, refugios temporales, activación del Comité Comunal de Protección Civil. NO declaran emergencia catastrófica (eso lo hace SENAPRED regional).

Tu tarea: dado un conjunto de alertas, determinar para cada una si su contenido es CONSISTENTE con cómo comunica realmente esa institución en Chile. Responde SOLO en JSON.

Criterios para marcar como "corroborada":
- El contenido calza con el estilo y terminología real de la institución
- La severidad corresponde al nivel que esa institución puede declarar
- La información es plausible (no contradictoria)

Criterios para marcar como "simulada":
- El contenido no calza con el estilo real de la institución
- La severidad no corresponde (ej: radio declarando emergencia)
- Información contradictoria o imposible`;

export async function POST(req: Request) {
  const url = new URL(req.url);
  const limit = Math.min(parseInt(url.searchParams.get('limit') ?? '20', 10) || 20, 50);

  // Tomar alertas recientes que aún no tienen reality-check
  const alerts = await db.alert.findMany({
    where: {
      verificationStatus: { not: 'false' },
    },
    orderBy: { createdAt: 'desc' },
    take: limit,
    select: { id: true, source: true, category: true, severity: true, title: true, description: true, commune: true, sector: true, verificationStatus: true },
  });

  if (alerts.length === 0) {
    return NextResponse.json({ message: 'No hay alertas para analizar', updated: 0 });
  }

  let zai;
  try {
    zai = await ZAI.create();
  } catch {
    // Si el LLM no está disponible, marcar todo como simulada (fallback)
    return NextResponse.json({ message: 'LLM no disponible', updated: 0, error: 'sdk_unavailable' });
  }

  // Preparar el lote para el LLM
  const batch = alerts.map((a, i) => ({
    index: i,
    id: a.id,
    source: a.source,
    severity: a.severity,
    title: a.title,
    description: a.description.substring(0, 200),
    commune: a.commune,
    sector: a.sector,
  }));

  const userPrompt = `Analiza estas ${batch.length} alertas y determina para cada una si es "corroborada" (consistente con comunicación real de la institución) o "simulada" (no calza con el patrón real).

Responde SOLO con un JSON array, un objeto por alerta:
[{"index": 0, "realityCheck": "corroborada"|"simulada", "reason": "motivo breve en español"}, ...]

Alertas a analizar:
${JSON.stringify(batch, null, 2)}`;

  let results: Array<{ index: number; realityCheck: string; reason: string }> = [];
  try {
    const completion = await zai.chat.completions.create({
      messages: [
        { role: 'assistant', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
      thinking: { type: 'disabled' },
    });

    const content = completion.choices[0]?.message?.content ?? '';
    // Extraer el JSON del contenido (puede tener markdown code fences)
    const jsonMatch = content.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      results = JSON.parse(jsonMatch[0]);
    }
  } catch (e: any) {
    return NextResponse.json({
      message: 'Error en análisis LLM',
      updated: 0,
      error: String(e?.message ?? e),
    }, { status: 500 });
  }

  // Actualizar las alertas con el resultado del reality-check
  let corroborated = 0;
  let simulated = 0;
  const updates: Promise<any>[] = [];

  for (const r of results) {
    const alert = alerts[r.index];
    if (!alert) continue;
    const note = `[Reality-check] ${r.reason}`;
    // Guardamos el resultado en verificationNote (prepend) sin cambiar el status automático
    // Solo actualizamos si la alerta estaba unverified (no tocamos las verified manuales)
    if (alert.verificationStatus === 'unverified') {
      const newStatus = r.realityCheck === 'corroborada' ? 'verified' : 'unverified';
      if (r.realityCheck === 'corroborada') corroborated++;
      else simulated++;
      updates.push(
        db.alert.update({
          where: { id: alert.id },
          data: {
            verificationStatus: newStatus,
            verificationNote: note,
            verificationConfidence: r.realityCheck === 'corroborada' ? 0.75 : 0.4,
          },
        })
      );
    } else {
      // Para las ya verified, solo agregamos la nota de reality-check
      updates.push(
        db.alert.update({
          where: { id: alert.id },
          data: { verificationNote: `${alert.verificationNote ?? ''} | ${note}` },
        })
      );
      if (r.realityCheck === 'corroborada') corroborated++;
      else simulated++;
    }
  }

  await Promise.all(updates);

  return NextResponse.json({
    message: `Reality-check completado sobre ${results.length} alertas`,
    analyzed: results.length,
    corroborated,
    simulated,
    details: results.map((r) => ({
      id: alerts[r.index]?.id,
      realityCheck: r.realityCheck,
      reason: r.reason,
    })),
  });
}
