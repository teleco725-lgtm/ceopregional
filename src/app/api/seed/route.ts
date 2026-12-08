import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { COMPLIANCE_CATALOG } from '@/lib/compliance-catalog';

// POST /api/seed - Inicializa datos base (fuentes + items de cumplimiento legal)
// Idempotente: solo inserta lo que no existe. Usa el catalogo centralizado.
export async function POST() {
  const sources = [
    { id: 'SENAPRED', displayName: 'SENAPRED', category: 'official', notes: 'Servicio Nacional de Prevención y Respuesta ante Desastres' },
    { id: 'SHOA', displayName: 'SHOA (Mareas y Oceanografía)', category: 'maritime', notes: 'Servicio Hidrográfico y Oceanográfico de la Armada' },
    { id: 'GUARDIAMARINA', displayName: 'Directemar / Autoridad Marítima / Guardiamarina', category: 'maritime', notes: 'Autoridad marítima' },
    { id: 'CBV2', displayName: 'CBV2 - Cuerpo de Bomberos Viña del Mar', category: 'fire', notes: 'Bomberos de Viña del Mar' },
    { id: 'CARABINEROS', displayName: 'Carabineros de Chile', category: 'police', notes: 'Orden público, vialidad y seguridad' },
    { id: 'RADIOS', displayName: 'Radios comunitarias y radioaficionados', category: 'radio', notes: 'Reportes ciudadanos no oficiales' },
  ];
  let upsertedSources = 0;
  for (const s of sources) {
    await db.alertSource.upsert({
      where: { id: s.id },
      create: { ...s, enabled: true, lastStatus: 'OK' },
      update: { displayName: s.displayName, category: s.category, notes: s.notes },
    });
    upsertedSources++;
  }

  // Usar el catalogo centralizado de 11 normas
  let upsertedCompliance = 0;
  for (const c of COMPLIANCE_CATALOG) {
    const existing = await db.complianceItem.findFirst({ where: { law: c.law, title: c.title } });
    if (existing) {
      await db.complianceItem.update({ where: { id: existing.id }, data: { description: c.description, status: c.status, article: c.article ?? null } });
    } else {
      await db.complianceItem.create({ data: { law: c.law, article: c.article ?? null, title: c.title, description: c.description, status: c.status } });
    }
    upsertedCompliance++;
  }

  return NextResponse.json({ ok: true, upsertedSources, upsertedCompliance, totalCompliance: COMPLIANCE_CATALOG.length });
}
