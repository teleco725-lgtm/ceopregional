import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getCached, setCached } from '@/lib/cache';
import { isAlertVigente, getProvince, PROVINCES } from '@/lib/province-mapping';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// GET /api/alerts/regional-filter
// Devuelve la consola de filtraje regional: qué alertas están vigentes (de hoy + TTL)
// y cuáles se purgarían, agrupado por provincia. Replica la lógica del COER.
export async function GET() {
  const cached = getCached("regional-filter");
  if (cached) return NextResponse.json(cached);

  const ahora = new Date();
  const allAlerts = await db.alert.findMany({
    where: { verificationStatus: 'verified' },
    orderBy: { createdAt: 'desc' },
    take: 200,
    select: { id: true, source: true, commune: true, province: true, title: true, category: true, severity: true, createdAt: true, verificationStatus: true },
  });

  const log: Array<{
    id: string;
    source: string;
    commune: string;
    province: string;
    title: string;
    createdAt: string;
    vigente: boolean;
    motivo: string;
    edadHoras: number;
    esDeHoy: boolean;
  }> = [];

  const vigentes: typeof log = [];
  const purgados: typeof log = [];
  const comunasConIncidentes = new Set<string>();
  const provinciasConIncidentes = new Set<string>();

  for (const a of allAlerts) {
    const province = a.province ?? getProvince(a.commune);
    const check = isAlertVigente(a.source, a.createdAt, ahora);
    const edadHoras = +((ahora.getTime() - new Date(a.createdAt).getTime()) / (60 * 60 * 1000)).toFixed(1);
    const esDeHoy = new Date(a.createdAt).toDateString() === ahora.toDateString();

    const entry = {
      id: a.id,
      source: a.source,
      commune: a.commune,
      province,
      title: a.title,
      createdAt: a.createdAt.toISOString(),
      vigente: check.vigente,
      motivo: check.motivo,
      edadHoras,
      esDeHoy,
    };
    log.push(entry);
    if (check.vigente) {
      vigentes.push(entry);
      comunasConIncidentes.add(a.commune);
      provinciasConIncidentes.add(province);
    } else {
      purgados.push(entry);
    }
  }

  return NextResponse.json({
    fechaFiltro: ahora.toISOString(),
    totalAnalizadas: allAlerts.length,
    vigentes: vigentes.length,
    purgadas: purgados.length,
    comunasConIncidentes: comunasConIncidentes.size,
    provinciasConIncidentes: [...provinciasConIncidentes],
    provincias: PROVINCES,
    vigentesList: vigentes,
    purgadasList: purgados.slice(0, 30),
    fullLog: log,
    criteria: {
      operational: '4h TTL (Bomberos, Carabineros, Guardiamarina, Radios, Muni-DES)',
      bulletins: '12h TTL (SENAPRED, CONAF, SHOA)',
      rule: 'Vigente = esDeHoy AND edad <= TTL',
    },
  });
}
