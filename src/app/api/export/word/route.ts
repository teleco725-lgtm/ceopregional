import {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType,
  Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType,
  PageOrientation, convertInchesToTwip,
} from 'docx';
import { gatherReportData, generateReportNarrative } from '@/lib/report-content';
import { MUNI_COLORS, SEVERITY_COLORS, CATEGORY_COLORS } from '@/lib/export-styling';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 60;

const SOURCE_LABELS: Record<string, string> = {
  SENAPRED: 'SENAPRED', CONAF_COGRID: 'CONAF / COGRID', SHOA: 'SHOA (Mareas)',
  GUARDIAMARINA: 'Guardiamarina', CBV2: 'CBV2 Bomberos Viña',
  CARABINEROS: 'Carabineros', RADIOS: 'Radios comunitarias',
  MUNI_DEMES: 'Muni Viña — Dirección de Emergencia y Seguridad',
};
const CATEGORY_LABELS: Record<string, string> = {
  INCENDIO: 'Incendio forestal/estructural', MAREA: 'Marea / marejada',
  SISMO: 'Sismo', ALUVION: 'Aluvión / derrumbe', METEO: 'Meteorológico',
  TSUNAMI: 'Tsunami', QUIMICO: 'Químico / fuga', ANTHROPIC: 'Antrópico / civil',
  RESCATE: 'Rescate', OTRO: 'Otro',
};

const c = (hex: string) => hex.replace('#', '');

function heading(text: string, level: (typeof HeadingLevel)[keyof typeof HeadingLevel] = HeadingLevel.HEADING_1) {
  return new Paragraph({
    heading: level,
    spacing: { before: 280, after: 140 },
    children: [new TextRun({ text, bold: true, color: c(MUNI_COLORS.tealDark), size: level === HeadingLevel.HEADING_1 ? 30 : 24 })],
  });
}

function para(text: string) {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { after: 140, line: 320 },
    children: [new TextRun({ text, size: 22, color: c(MUNI_COLORS.black) })],
  });
}

function kpiCell(label: string, value: string | number, color: string) {
  return new TableCell({
    shading: { type: ShadingType.SOLID, color: c(color), fill: c(color) },
    margins: { top: 120, bottom: 120, left: 120, right: 120 },
    children: [
      new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: String(value), bold: true, size: 36, color: 'FFFFFF' })] }),
      new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: label, size: 16, color: 'FFFFFF' })] }),
    ],
  });
}

function dataTable(headers: string[], rows: (string | number)[][], accentColor: string) {
  const headerCells = headers.map((h) =>
    new TableCell({
      shading: { type: ShadingType.SOLID, color: c(accentColor), fill: c(accentColor) },
      children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: h, bold: true, color: 'FFFFFF', size: 20 })] })],
    })
  );
  const bodyRows = rows.map((r, i) =>
    new TableRow({
      children: r.map((cell) =>
        new TableCell({
          shading: i % 2 ? { type: ShadingType.SOLID, color: 'F0FDFA', fill: 'F0FDFA' } : undefined,
          children: [new Paragraph({ children: [new TextRun({ text: String(cell), size: 20, color: c(MUNI_COLORS.black) })] })],
        })
      ),
    })
  );
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [new TableRow({ tableHeader: true, children: headerCells }), ...bodyRows],
  });
}

// GET /api/export/word
export async function GET() {
  const data = await gatherReportData();
  const narrative = await generateReportNarrative(data);
  const s = data.stats;

  const doc = new Document({
    creator: 'COEP Regional',
    title: 'Informe COEP Regional',
    description: 'Informe de monitoreo de emergencias',
    sections: [{
      properties: {
        page: {
          margin: convertInchesToTwip(0.8),
          size: { orientation: PageOrientation.PORTRAIT },
        },
      },
      children: [
        // ---- Portada ----
        new Paragraph({ spacing: { before: 2400 } }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 200 },
          children: [new TextRun({ text: 'COEP Regional', size: 24, color: c(MUNI_COLORS.amberDark), bold: true })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 100 },
          children: [new TextRun({ text: 'Centro de Operaciones de Emergencias', size: 48, color: c(MUNI_COLORS.teal), bold: true })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 600 },
          children: [new TextRun({ text: 'COEP Regional', size: 36, color: c(MUNI_COLORS.tealDark) })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 200 },
          children: [new TextRun({ text: 'Informe de monitoreo de alertas', size: 28, color: c(MUNI_COLORS.slate) })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: `${data.fecha} · Región de Valparaíso`, size: 22, color: c(MUNI_COLORS.slate) })],
        }),
        new Paragraph({ spacing: { before: 800 } }),
        // Banda de KPIs
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [new TableRow({
            children: [
              kpiCell('Total alertas', s.total, MUNI_COLORS.teal),
              kpiCell('Activas 24h', s.activas24h, MUNI_COLORS.amber),
              kpiCell('Alta severidad', s.altaSeveridad, MUNI_COLORS.red),
              kpiCell('Fichas de Registro de Operativo', s.fichasCount, MUNI_COLORS.emerald),
            ],
          })],
        }),

        // ---- 1. Resumen ejecutivo ----
        heading('1. Resumen ejecutivo', HeadingLevel.HEADING_1),
        para(narrative.resumen),

        // ---- 2. Alertas por fuente ----
        heading('2. Alertas por fuente emisora', HeadingLevel.HEADING_1),
        para(narrative.analisisFuentes),
        dataTable(
          ['Fuente', 'Alertas', '% del total'],
          s.bySource.map((x) => [SOURCE_LABELS[x.source] ?? x.source, x.count, s.total ? `${(x.count / s.total * 100).toFixed(1)}%` : '0%']),
          MUNI_COLORS.teal
        ),

        // ---- 3. Tipos de eventos ----
        heading('3. Tipos de eventos monitoreados', HeadingLevel.HEADING_1),
        para(narrative.analisisCategorias),
        dataTable(
          ['Tipo de evento', 'Alertas'],
          s.byCategory.map((x) => [CATEGORY_LABELS[x.category] ?? x.category, x.count]),
          MUNI_COLORS.orange
        ),

        // ---- 4. Mareas y costa ----
        heading('4. Mareas y costa (SHOA)', HeadingLevel.HEADING_1),
        para(narrative.mareas),
        s.byTide.length ? dataTable(
          ['Nivel de marea', 'Alertas', 'Observación'],
          s.byTide.map((t) => [`Marea ${(t.tideLevel ?? '').toLowerCase()}`, t.count,
            t.tideLevel === 'ALTA' ? 'Riesgo de anegamiento costero' : t.tideLevel === 'MEDIA' ? 'Sin riesgo inmediato' : 'Sin riesgo']),
          MUNI_COLORS.cyan
        ) : para('Aún no se han registrado alertas de marea.'),

        // ---- 5. Por comuna (región) ----
        heading('5. Distribución por comuna', HeadingLevel.HEADING_1),
        para('La cobertura del monitoreo abarca la Región de Valparaíso, con foco en la comuna de Viña del Mar. La siguiente tabla muestra la cantidad de alertas por comuna.'),
        dataTable(
          ['Comuna', 'Alertas'],
          s.byCommune.map((x) => [x.commune, x.count]),
          MUNI_COLORS.teal
        ),

        // ---- 6. Fichas de Registro de Operativo ----
        heading('6. Fichas de Registro de Operativo registradas', HeadingLevel.HEADING_1),
        para(`Se han registrado ${data.fichasCount} fichas de registro de operativo conforme al procedimiento del SENAPRED (DS 140). De estas, ${data.fichasAbiertas} permanecen abiertas y requieren cierre o actualización.`),
        data.fichas.length ? dataTable(
          ['N° Ficha', 'Fecha', 'Nivel', 'Estado', 'Sector', 'Damnif.'],
          data.fichas.slice(0, 15).map((f) => [
            f.fichaNumber,
            new Date(f.createdAt).toLocaleDateString('es-CL'),
            f.level, f.status, f.zone ?? f.address ?? '', f.affectedPeople,
          ]),
          MUNI_COLORS.amberDark
        ) : para('Aún no se han registrado fichas de registro de operativo.'),

        // ---- 7. Marco legal ----
        heading('7. Marco legal y cumplimiento', HeadingLevel.HEADING_1),
        para(narrative.cumplimiento),
        dataTable(
          ['Norma', 'Ítem', 'Estado'],
          data.compliance.slice(0, 12).map((x) => [x.law, x.title, x.status]),
          MUNI_COLORS.slate
        ),

        // ---- 8. Conclusiones ----
        heading('8. Conclusiones y próximos pasos', HeadingLevel.HEADING_1),
        para(narrative.conclusiones),

        // ---- Pie ----
        new Paragraph({ spacing: { before: 400 } }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({
            text: `Informe generado el ${data.fecha} · COEP Regional · COEP Regional`,
            size: 16, italics: true, color: c(MUNI_COLORS.slateLight),
          })],
        }),
      ],
    }],
  });

  const buffer = await Packer.toBuffer(doc);
  const filename = `Informe-COEP-Vina-del-Mar_${new Date().toISOString().slice(0, 10)}.docx`;
  return new Response(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  });
}
