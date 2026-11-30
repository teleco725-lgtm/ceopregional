import ExcelJS from 'exceljs';
import { gatherReportData } from '@/lib/report-content';
import { MUNI_COLORS, SEVERITY_COLORS, CATEGORY_COLORS } from '@/lib/export-styling';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const SOURCE_LABELS: Record<string, string> = {
  SENAPRED: 'SENAPRED',
  CONAF_COGRID: 'CONAF / COGRID',
  SHOA: 'SHOA (Mareas)',
  GUARDIAMARINA: 'Guardiamarina',
  CBV2: 'CBV2 Bomberos Viña',
  CARABINEROS: 'Carabineros',
  RADIOS: 'Radios comunitarias',
  MUNI_DEMES: 'Muni Viña — Dirección Emergencia y Seguridad',
};

const CATEGORY_LABELS: Record<string, string> = {
  INCENDIO: 'Incendio forestal/estructural',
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

// GET /api/export/excel
// Descarga un libro Excel profesional con múltiples hojas, colores profesionales,
// encabezados estilizados y datos tabulares de alertas, fichas de registro de operativo y cumplimiento.
export async function GET() {
  const data = await gatherReportData();
  const wb = new ExcelJS.Workbook();
  wb.creator = 'CEOP Regional';
  wb.created = new Date();
  wb.properties.title = 'Informe CEOP Regional';

  // ---- Hoja 1: Portada / Resumen ----
  const s1 = wb.addWorksheet('Resumen', { properties: { tabColor: MUNI_COLORS.teal } });
  s1.columns = [{ width: 32 }, { width: 22 }, { width: 18 }];

  // Banda superior con gradiente municipal (simulado con celdas de color)
  s1.mergeCells('A1:C2');
  const titleCell = s1.getCell('A1');
  titleCell.value = 'Centro de Operaciones de Emergencias';
  titleCell.font = { size: 18, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: MUNI_COLORS.teal } };

  s1.mergeCells('A3:C3');
  const sub = s1.getCell('A3');
  sub.value = 'Informe de monitoreo — CEOP Regional';
  sub.font = { size: 12, italic: true, color: { argb: 'FFFFFFFF' } };
  sub.alignment = { vertical: 'middle', horizontal: 'center' };
  sub.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: MUNI_COLORS.amberDark } };

  // Metadata
  const meta: [string, string][] = [
    ['Fecha del informe', data.fecha],
    ['Período', data.periodo],
    ['Región', 'Valparaíso'],
    ['Comuna cabecera', 'Viña del Mar'],
    ['Fuentes monitoreadas', String(data.fuentes.length || 8)],
  ];
  let row = 5;
  for (const [k, v] of meta) {
    s1.getCell(`A${row}`).value = k;
    s1.getCell(`A${row}`).font = { bold: true, color: { argb: MUNI_COLORS.tealDark } };
    s1.mergeCells(`B${row}:C${row}`);
    s1.getCell(`B${row}`).value = v;
    row++;
  }

  row += 1;
  // KPIs
  s1.getCell(`A${row}`).value = 'Cifras clave';
  s1.getCell(`A${row}`).font = { size: 14, bold: true, color: { argb: MUNI_COLORS.amberDark } };
  s1.mergeCells(`A${row}:C${row}`);
  row++;
  const kpis: [string, number, string][] = [
    ['Total de alertas registradas', data.stats.total, MUNI_COLORS.teal],
    ['Alertas activas (últimas 24h)', data.stats.activas24h, MUNI_COLORS.amber],
    ['Alertas de alta severidad', data.stats.altaSeveridad, MUNI_COLORS.red],
    ['Fichas de Registro de Operativo registradas', data.stats.fichasCount, MUNI_COLORS.emerald],
    ['Fichas de Registro de Operativo abiertas', data.stats.fichasAbiertas, MUNI_COLORS.orange],
  ];
  for (const [label, val, color] of kpis) {
    s1.getCell(`A${row}`).value = label;
    s1.getCell(`B${row}`).value = val;
    s1.getCell(`C${row}`).value = '';
    s1.getCell(`A${row}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: color + '20' } };
    s1.getCell(`B${row}`).font = { bold: true, size: 13, color: { argb: color } };
    s1.getCell(`B${row}`).alignment = { horizontal: 'center' };
    row++;
  }

  // ---- Hoja 2: Alertas detalladas ----
  const s2 = wb.addWorksheet('Alertas', { properties: { tabColor: MUNI_COLORS.amber }, views: [{ state: 'frozen', ySplit: 1 }] });
  s2.columns = [
    { header: 'Fecha', key: 'fecha', width: 18 },
    { header: 'Hora', key: 'hora', width: 10 },
    { header: 'Fuente', key: 'fuente', width: 26 },
    { header: 'Tipo', key: 'tipo', width: 22 },
    { header: 'Severidad', key: 'sev', width: 14 },
    { header: 'Estado', key: 'estado', width: 14 },
    { header: 'Título', key: 'titulo', width: 50 },
    { header: 'Sector', key: 'sector', width: 22 },
    { header: 'Comuna', key: 'comuna', width: 18 },
    { header: 'Latitud', key: 'lat', width: 10 },
    { header: 'Longitud', key: 'lng', width: 10 },
  ];
  // Estilo encabezado
  s2.getRow(1).eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: MUNI_COLORS.teal } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
    cell.border = { bottom: { style: 'medium', color: { argb: MUNI_COLORS.amber } } };
  });
  for (const a of data.alertasRecientes) {
    const d = new Date(a.createdAt);
    const r = s2.addRow({
      fecha: d.toLocaleDateString('es-CL'),
      hora: d.toLocaleTimeString('es-CL', { hour: '2-digit', minute: '2-digit' }),
      fuente: SOURCE_LABELS[a.source] ?? a.source,
      tipo: CATEGORY_LABELS[a.category] ?? a.category,
      sev: a.severity,
      estado: a.status,
      titulo: a.title,
      sector: a.sector ?? '',
      comuna: a.commune,
      lat: a.latitude,
      lng: a.longitude,
    });
    // Color de severidad en la celda
    const sevColor = SEVERITY_COLORS[a.severity];
    r.getCell(5).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: sevColor + '30' } };
    r.getCell(5).font = { bold: true, color: { argb: sevColor } };
  }
  s2.autoFilter = { from: 'A1', to: `K${data.alertasRecientes.length + 1}` };

  // ---- Hoja 3: Resumen por fuente ----
  const s3 = wb.addWorksheet('Por fuente', { properties: { tabColor: MUNI_COLORS.emerald } });
  s3.columns = [{ header: 'Fuente', key: 'fuente', width: 40 }, { header: 'Alertas', key: 'count', width: 14 }, { header: '% del total', key: 'pct', width: 14 }];
  s3.getRow(1).eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: MUNI_COLORS.teal } };
  });
  for (const s of data.stats.bySource) {
    const r = s3.addRow({
      fuente: SOURCE_LABELS[s.source] ?? s.source,
      count: s.count,
      pct: data.stats.total ? +(s.count / data.stats.total * 100).toFixed(1) : 0,
    });
    r.getCell(2).alignment = { horizontal: 'center' };
    r.getCell(3).alignment = { horizontal: 'center' };
    r.getCell(3).numFmt = '0.0"%"';
  }
  // Fila total
  const totalRow = s3.addRow({ fuente: 'TOTAL', count: data.stats.total, pct: 100 });
  totalRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: MUNI_COLORS.amberDark } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: MUNI_COLORS.amberLight } };
  });

  // ---- Hoja 4: Por tipo de catástrofe ----
  const s4 = wb.addWorksheet('Por tipo', { properties: { tabColor: MUNI_COLORS.orange } });
  s4.columns = [{ header: 'Tipo de evento', key: 'tipo', width: 36 }, { header: 'Alertas', key: 'count', width: 14 }];
  s4.getRow(1).eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: MUNI_COLORS.teal } };
  });
  for (const s of data.stats.byCategory) {
    const r = s4.addRow({ tipo: CATEGORY_LABELS[s.category] ?? s.category, count: s.count });
    const color = CATEGORY_COLORS[s.category] ?? MUNI_COLORS.slate;
    r.getCell(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: color + '20' } };
    r.getCell(2).alignment = { horizontal: 'center' };
  }

  // ---- Hoja 5: Mareas SHOA ----
  const s5 = wb.addWorksheet('Mareas SHOA', { properties: { tabColor: MUNI_COLORS.cyan } });
  s5.columns = [{ header: 'Nivel de marea', key: 'nivel', width: 22 }, { header: 'Alertas', key: 'count', width: 14 }, { header: 'Observación', key: 'obs', width: 50 }];
  s5.getRow(1).eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: MUNI_COLORS.cyan } };
  });
  const tideObs: Record<string, string> = {
    ALTA: 'Riesgo de anegamiento en costa baja. Restringir tránsito costero.',
    MEDIA: 'Sin riesgos inmediatos. Mantener monitoreo.',
    BAJA: 'Sin riesgos. Contexto operativo.',
  };
  if (data.stats.byTide.length === 0) {
    s5.addRow({ nivel: 'Sin datos', count: 0, obs: 'Aún no se han recibido alertas de marea.' });
  } else {
    for (const t of data.stats.byTide) {
      s5.addRow({ nivel: `Marea ${t.tideLevel?.toLowerCase()}`, count: t.count, obs: tideObs[t.tideLevel ?? ''] ?? '' });
    }
  }

  // ---- Hoja 6: Fichas de Registro de Operativo ----
  const s6 = wb.addWorksheet('Fichas de Registro de Operativo', { properties: { tabColor: MUNI_COLORS.amberDark } });
  s6.columns = [
    { header: 'N° Ficha', key: 'n', width: 16 },
    { header: 'Fecha', key: 'fecha', width: 14 },
    { header: 'Nivel', key: 'nivel', width: 14 },
    { header: 'Estado', key: 'estado', width: 14 },
    { header: 'Dirección', key: 'dir', width: 36 },
    { header: 'Sector', key: 'sector', width: 22 },
    { header: 'Damnif.', key: 'd', width: 10 },
    { header: 'Evacuad.', key: 'e', width: 10 },
    { header: 'Heridos', key: 'h', width: 10 },
    { header: 'Fallec.', key: 'f', width: 10 },
    { header: 'Viviend.', key: 'v', width: 10 },
    { header: 'Cuerpos', key: 'cuerpos', width: 36 },
  ];
  s6.getRow(1).eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: MUNI_COLORS.amberDark } };
  });
  for (const f of data.fichas) {
    let bodies: string[] = [];
    try { bodies = JSON.parse(f.involvedBodies || '[]'); } catch {}
    s6.addRow({
      n: f.fichaNumber,
      fecha: new Date(f.createdAt).toLocaleDateString('es-CL'),
      nivel: f.level,
      estado: f.status,
      dir: f.address ?? '',
      sector: f.zone ?? '',
      d: f.affectedPeople, e: f.evacuated, h: f.injured, f: f.deceased, v: f.homesAffected,
      cuerpos: bodies.join(', '),
    });
  }

  // ---- Hoja 7: Cumplimiento legal ----
  const s7 = wb.addWorksheet('Cumplimiento legal', { properties: { tabColor: MUNI_COLORS.slate } });
  s7.columns = [
    { header: 'Norma', key: 'ley', width: 28 },
    { header: 'Ítem', key: 'titulo', width: 44 },
    { header: 'Estado', key: 'estado', width: 16 },
    { header: 'Descripción', key: 'desc', width: 70 },
  ];
  s7.getRow(1).eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: MUNI_COLORS.slate } };
  });
  for (const c of data.compliance) {
    s7.addRow({ ley: c.law, titulo: c.title, estado: c.status, desc: c.description });
  }

  // ---- Hoja 8: Por comuna (región) ----
  const s8 = wb.addWorksheet('Por comuna', { properties: { tabColor: MUNI_COLORS.tealLight } });
  s8.columns = [{ header: 'Comuna', key: 'comuna', width: 30 }, { header: 'Alertas', key: 'count', width: 14 }];
  s8.getRow(1).eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: MUNI_COLORS.teal } };
  });
  for (const c of data.stats.byCommune) {
    s8.addRow({ comuna: c.commune, count: c.count });
  }

  // Generar buffer
  const buffer = await wb.xlsx.writeBuffer();
  const filename = `CEOP-Vina-del-Mar_${new Date().toISOString().slice(0, 10)}.xlsx`;
  return new Response(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  });
}
