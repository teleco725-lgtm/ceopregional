import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// POST /api/seed - Inicializa datos base (fuentes + items de cumplimiento legal)
// Idempotente: solo inserta lo que no existe.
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

  const compliance: Array<{ law: string; article?: string; title: string; description: string; status: string }> = [
    {
      law: 'Ley 21.364',
      article: 'Art. 1-5',
      title: 'Creación del SENAPRED y SINAPRED',
      description: 'Ley que crea el Servicio Nacional de Prevención y Respuesta ante Desastres (SENAPRED) y el Sistema Nacional de Prevención y Respuesta ante Desastres (SINAPRED), sucesor de ONEMI. Define roles del Estado, regiones y municipios en protección civil.',
      status: 'compliant',
    },
    {
      law: 'Decreto Supremo N°140',
      title: 'Reglamento SENAPRED',
      description: 'Reglamento que regula la organización, funcionamiento y procedimientos del SENAPRED, incluyendo declaraciones de Alerta Temprana, Alerta y Emergencia.',
      status: 'compliant',
    },
    {
      law: 'Política Nacional de Seguridad Escolar',
      title: 'Plan de Seguridad Escolar (MINEDUC / SENAPRED)',
      description: 'Establece la obligación de todo establecimiento educacional de contar con un Plan Integral de Seguridad Escolar (PISE) y realizar simulacros al menos 2 veces al año.',
      status: 'partial',
    },
    {
      law: 'Ley 19.628',
      article: 'BCN idNorma=1209272',
      title: 'Protección de datos personales',
      description: 'Ley sobre Protección de la Vida Privada. Aplica a datos personales registrados en fichas de registro de operativo (víctimas, damnificados). Exige consentimiento, seguridad y finalidad. URL BCN: https://www.bcn.cl/leychile/navegar?idNorma=1209272',
      status: 'compliant',
    },
    {
      law: 'Ley 21.663',
      article: 'BCN idNorma=1202434',
      title: 'Marco Nacional de Ciberseguridad',
      description: 'Crea la Agencia Nacional de Ciberseguridad (ANCS) y obligaciones para servicios esenciales. Sistema de alertas con datos de catástrofes se considera servicio de importancia vital. URL BCN: https://www.bcn.cl/leychile/navegar?idNorma=1202434',
      status: 'partial',
    },
    {
      law: 'Ley 18.046',
      article: 'BCN idNorma=1036936',
      title: 'Régimen jurídico de los Cuerpos de Bomberos',
      description: 'Ley que establece el régimen jurídico de los Cuerpos de Bomberos de Chile. Reconoce a CBV2 como cuerpo colaborador de la autoridad en emergencias. URL BCN: https://www.bcn.cl/leychile/navegar?idNorma=1036936',
      status: 'compliant',
    },
    {
      law: 'Política SENAPRED - Ficha de Emergencia',
      title: 'Ficha de Registro de Operativo (Inicial/Intermedia/Cierre)',
      description: 'Instructivo SENAPRED exige el registro de Fichas de Emergencia (FIB) en cada evento declarado: cardinal, intermedia y de cierre, con cuerpos involucrados.',
      status: 'compliant',
    },
    {
      law: 'Resolución Exenta SEA',
      title: 'Plan Comunal de Protección Civil Viña del Mar',
      description: 'La Municipalidad de Viña del Mar mantiene un Plan Comunal de Protección Civil vigente con identificación de riesgos sectoriales, áreas de riesgo y procedimientos.',
      status: 'compliant',
    },
    {
      law: 'ISO 27001',
      title: 'Sistema de Gestión de Seguridad de la Información (SGSI)',
      description: 'Estándar internacional aplicable a sistemas de información con datos sensibles de emergencias. Recomendado por Ley 21.663 para servicios esenciales.',
      status: 'pending',
    },
    {
      law: 'Ley 21.097',
      title: 'Transparencia y Acceso a la Información',
      description: 'Las alertas y fichas de registro de operativo con información pública deben estar disponibles para solicitud de transparencia, salvo reserva legal (datos personales Ley 19.628).',
      status: 'compliant',
    },
    {
      law: 'Plan Regional Valparaíso',
      title: 'Plan Regional de Protección Civil Valparaíso',
      description: 'Estructura regional del SINAPRED. Incluye Comité de Operaciones de Emergencia (COE) regional con asiento en Valparaíso.',
      status: 'compliant',
    },
  ];
  let upsertedCompliance = 0;
  for (const c of compliance) {
    const existing = await db.complianceItem.findFirst({ where: { law: c.law, title: c.title } });
    if (existing) {
      await db.complianceItem.update({ where: { id: existing.id }, data: { description: c.description, status: c.status } });
    } else {
      await db.complianceItem.create({ data: { ...c } });
    }
    upsertedCompliance++;
  }

  return NextResponse.json({ ok: true, upsertedSources, upsertedCompliance });
}
