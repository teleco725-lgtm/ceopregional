import PDFDocument from 'pdfkit';
import { gatherReportData, generateReportNarrative } from '@/lib/report-content';
import { MUNI_COLORS } from '@/lib/export-styling';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 60;

const SOURCE_LABELS: Record<string, string> = {
  SENAPRED: 'SENAPRED', CONAF_COGRID: 'CONAF / COGRID', SHOA: 'SHOA (Mareas)',
  GUARDIAMARINA: 'Guardiamarina', CBV2: 'CBV2 Bomberos Viña', CARABINEROS: 'Carabineros',
  RADIOS: 'Radios comunitarias', MUNI_DEMES: 'Muni — Dirección de Emergencia y Seguridad',
};
const CATEGORY_LABELS: Record<string, string> = {
  INCENDIO: 'Incendio forestal/estructural', MAREA: 'Marea / marejada', SISMO: 'Sismo',
  ALUVION: 'Aluvión / derrumbe', METEO: 'Meteorológico', TSUNAMI: 'Tsunami',
  QUIMICO: 'Químico / fuga', ANTHROPIC: 'Antrópico / civil', RESCATE: 'Rescate', OTRO: 'Otro',
};

const c = (hex: string) => `#${hex}`;

// GET /api/export/pdf
// Informe PDF profesional con colores profesionales, mismo contenido que Word.
export async function GET() {
  const data = await gatherReportData();
  const narrative = await generateReportNarrative(data);
  const s = data.stats;

  return new Promise<Response>((resolve) => {
    const doc = new PDFDocument({ size: 'LETTER', margin: 60, bufferPages: true });
    const chunks: Buffer[] = [];
    doc.on('data', (b: Buffer) => chunks.push(b));
    doc.on('end', () => {
      const buffer = Buffer.concat(chunks);
      const filename = `Informe-CEOP-Vina-del-Mar_${new Date().toISOString().slice(0, 10)}.pdf`;
      resolve(new Response(buffer, {
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="${filename}"`,
        },
      }));
    });

    // ===== Portada =====
    // Banda teal superior
    doc.rect(0, 0, doc.page.width, 180).fill(c(MUNI_COLORS.teal));
    doc.rect(0, 180, doc.page.width, 8).fill(c(MUNI_COLORS.amber));
    doc.fillColor('#FFFFFF').fontSize(13).font('Helvetica-Bold')
      .text('CEOP Regional', 60, 50, { width: doc.page.width - 120, align: 'center' });
    doc.fontSize(32).text('Centro de Operaciones de Emergencias', 60, 80, { align: 'center' });
    doc.fontSize(18).fillColor(c(MUNI_COLORS.cream)).text('CEOP Regional', 60, 130, { align: 'center' });

    doc.moveDown(4);
    doc.fillColor(c(MUNI_COLORS.slate)).fontSize(13).font('Helvetica')
      .text(`Informe de monitoreo de alertas`, { align: 'center' });
    doc.text(`${data.fecha} · Región de Valparaíso`, { align: 'center' });

    doc.moveDown(2);
    // KPIs como tarjetas de color
    const kpis = [
      { label: 'Total alertas', value: s.total, color: MUNI_COLORS.teal },
      { label: 'Activas 24h', value: s.activas24h, color: MUNI_COLORS.amber },
      { label: 'Alta severidad', value: s.altaSeveridad, color: MUNI_COLORS.red },
      { label: 'Fichas de Registro de Operativo', value: s.fichasCount, color: MUNI_COLORS.emerald },
    ];
    const cardW = 110; const cardH = 80; const gap = 14;
    const totalW = kpis.length * cardW + (kpis.length - 1) * gap;
    let x = (doc.page.width - totalW) / 2;
    for (const k of kpis) {
      doc.roundedRect(x, doc.y, cardW, cardH, 8).fill(c(k.color));
      doc.fillColor('#FFFFFF').fontSize(28).font('Helvetica-Bold')
        .text(String(k.value), x, doc.y + 15, { width: cardW, align: 'center' });
      doc.fontSize(9).font('Helvetica').text(k.label, x, doc.y + 50, { width: cardW, align: 'center' });
      x += cardW + gap;
    }
    doc.moveDown(6);

    // ===== 1. Resumen ejecutivo =====
    sectionHeading(doc, '1. Resumen ejecutivo');
    para(doc, narrative.resumen);

    // ===== 2. Alertas por fuente =====
    sectionHeading(doc, '2. Alertas por fuente emisora');
    para(doc, narrative.analisisFuentes);
    renderTable(doc, ['Fuente', 'Alertas', '%'], s.bySource.map((x) => [SOURCE_LABELS[x.source] ?? x.source, String(x.count), s.total ? `${(x.count / s.total * 100).toFixed(1)}%` : '0%']), MUNI_COLORS.teal);

    // ===== 3. Tipos de eventos =====
    sectionHeading(doc, '3. Tipos de eventos monitoreados');
    para(doc, narrative.analisisCategorias);
    renderTable(doc, ['Tipo de evento', 'Alertas'], s.byCategory.map((x) => [CATEGORY_LABELS[x.category] ?? x.category, String(x.count)]), MUNI_COLORS.orange);

    // ===== 4. Mareas y costa =====
    sectionHeading(doc, '4. Mareas y costa (SHOA)');
    para(doc, narrative.mareas);
    if (s.byTide.length) {
      renderTable(doc, ['Nivel de marea', 'Alertas', 'Observación'], s.byTide.map((t) => [`Marea ${(t.tideLevel ?? '').toLowerCase()}`, String(t.count), t.tideLevel === 'ALTA' ? 'Riesgo de anegamiento' : t.tideLevel === 'MEDIA' ? 'Sin riesgo inmediato' : 'Sin riesgo']), MUNI_COLORS.cyan);
    }

    // ===== 5. Por comuna =====
    doc.addPage();
    sectionHeading(doc, '5. Distribución por comuna');
    para(doc, 'La cobertura del monitoreo abarca la Región de Valparaíso, con foco en la comuna de Viña del Mar.');
    renderTable(doc, ['Comuna', 'Alertas'], s.byCommune.map((x) => [x.commune, String(x.count)]), MUNI_COLORS.teal);

    // ===== 6. Fichas de Registro de Operativo =====
    sectionHeading(doc, '6. Fichas de Registro de Operativo registradas');
    para(doc, `Se han registrado ${data.fichasCount} fichas de registro de operativo conforme al DS 140. De estas, ${data.fichasAbiertas} permanecen abiertas.`);
    if (data.fichas.length) {
      renderTable(doc, ['N° Ficha', 'Fecha', 'Nivel', 'Estado', 'Sector'], data.fichas.slice(0, 12).map((f) => [f.fichaNumber, new Date(f.createdAt).toLocaleDateString('es-CL'), f.level, f.status, (f.zone ?? f.address ?? '').slice(0, 25)]), MUNI_COLORS.amberDark);
    }

    // ===== 7. Marco legal =====
    sectionHeading(doc, '7. Marco legal y cumplimiento');
    para(doc, narrative.cumplimiento);
    renderTable(doc, ['Norma', 'Ítem', 'Estado'], data.compliance.slice(0, 10).map((x) => [x.law, x.title.slice(0, 30), x.status]), MUNI_COLORS.slate);

    // ===== 8. Conclusiones =====
    sectionHeading(doc, '8. Conclusiones y próximos pasos');
    para(doc, narrative.conclusiones);

    // Pie de página en cada página
    const pages = doc.bufferedPageCount;
    for (let i = 0; i < pages; i++) {
      doc.switchToPage(i);
      doc.fillColor(c(MUNI_COLORS.slateLight)).fontSize(8).font('Helvetica-Oblique')
        .text(`CEOP Regional · CEOP Regional · ${data.fecha} · pág. ${i + 1}/${pages}`, 60, doc.page.height - 40, { align: 'center' });
    }

    doc.end();
  });
}

function sectionHeading(doc: PDFDocument.PDFDocument, text: string) {
  doc.moveDown(0.8);
  // Línea decorativa
  doc.fillColor(c(MUNI_COLORS.amber)).rect(60, doc.y + 2, 6, 18).fill();
  doc.fillColor(c(MUNI_COLORS.tealDark)).fontSize(16).font('Helvetica-Bold').text(text, 74, doc.y, { spaceAfter: 8 });
  doc.moveDown(0.5);
  doc.fillColor(c(MUNI_COLORS.black));
}

function para(doc: PDFDocument.PDFDocument, text: string) {
  doc.fillColor(c(MUNI_COLORS.black)).fontSize(10.5).font('Helvetica')
    .text(text, { width: doc.page.width - 120, align: 'justify', lineGap: 4 });
  doc.moveDown(0.6);
}

function renderTable(doc: PDFDocument.PDFDocument, headers: string[], rows: string[][], accent: string) {
  const startY = doc.y + 4;
  const tableX = 60;
  const tableW = doc.page.width - 120;
  const colCount = headers.length;
  const colW = tableW / colCount;

  // Encabezado
  doc.rect(tableX, startY, tableW, 22).fill(c(accent));
  doc.fillColor('#FFFFFF').fontSize(9).font('Helvetica-Bold');
  headers.forEach((h, i) => {
    doc.text(h, tableX + i * colW + 6, startY + 6, { width: colW - 12 });
  });

  // Filas
  let y = startY + 22;
  doc.font('Helvetica').fontSize(8.5).fillColor(c(MUNI_COLORS.black));
  rows.forEach((row, ri) => {
    const rowH = 18;
    if (ri % 2 === 1) {
      doc.rect(tableX, y, tableW, rowH).fill(c(MUNI_COLORS.mist));
    }
    doc.fillColor(c(MUNI_COLORS.black));
    row.forEach((cell, i) => {
      doc.text(cell, tableX + i * colW + 6, y + 4, { width: colW - 12, ellipsis: true });
    });
    y += rowH;
    if (y > doc.page.height - 80) { doc.addPage(); doc.y = 60; return; }
  });
  doc.y = y + 8;
}
