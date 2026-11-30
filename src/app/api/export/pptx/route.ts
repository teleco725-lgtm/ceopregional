import PptxGenJS from 'pptxgenjs';
import { gatherReportData, generateReportNarrative } from '@/lib/report-content';
import { MUNI_COLORS } from '@/lib/export-styling';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 60;

const SOURCE_LABELS: Record<string, string> = {
  SENAPRED: 'SENAPRED', CONAF_COGRID: 'CONAF / COGRID', SHOA: 'SHOA (Mareas)',
  GUARDIAMARINA: 'Guardiamarina', CBV2: 'CBV2 Bomberos', CARABINEROS: 'Carabineros',
  RADIOS: 'Radios comunitarias', MUNI_DEMES: 'Muni — Dirección Emergencia y Seguridad',
};

// GET /api/export/pptx
// Presentación didáctica con colores profesionales. Diseño limpio y fácil de seguir.
export async function GET() {
  const data = await gatherReportData();
  const narrative = await generateReportNarrative(data);
  const s = data.stats;
  const teal = MUNI_COLORS.teal;
  const amber = MUNI_COLORS.amber;
  const cream = MUNI_COLORS.cream;

  const pptx = new PptxGenJS();
  pptx.defineLayout({ name: 'WIDE', width: 13.33, height: 7.5 });
  pptx.layout = 'WIDE';
  pptx.author = 'CEOP Regional';
  pptx.title = 'Informe CEOP Regional';

  // Slide 1: Portada
  const sl1 = pptx.addSlide();
  sl1.background = { color: cream };
  // Banda lateral teal
  sl1.addShape('rect', { x: 0, y: 0, w: 0.35, h: 7.5, fill: { color: teal } });
  sl1.addShape('rect', { x: 0.35, y: 0, w: 0.12, h: 7.5, fill: { color: amber } });
  sl1.addText('CEOP Regional', { x: 0.8, y: 1.5, w: 11, h: 0.5, fontFace: 'Calibri', fontSize: 18, color: amber, bold: true });
  sl1.addText('Centro de Operaciones\nde Emergencias', { x: 0.8, y: 2.2, w: 11.5, h: 2.2, fontFace: 'Calibri', fontSize: 54, color: teal, bold: true, lineSpacingMultiple: 1.1 });
  sl1.addText('CEOP Regional', { x: 0.8, y: 4.6, w: 11, h: 0.6, fontFace: 'Calibri', fontSize: 28, color: MUNI_COLORS.tealDark });
  sl1.addText(`Informe de monitoreo · ${data.fecha}`, { x: 0.8, y: 5.5, w: 11, h: 0.4, fontFace: 'Calibri', fontSize: 16, color: MUNI_COLORS.slate });
  sl1.addText('Región de Valparaíso', { x: 0.8, y: 5.95, w: 11, h: 0.4, fontFace: 'Calibri', fontSize: 16, color: MUNI_COLORS.slate });

  // Slide 2: ¿Qué monitoreamos?
  const sl2 = pptx.addSlide();
  sl2.background = { color: 'FFFFFF' };
  sl2.addShape('rect', { x: 0, y: 0, w: 13.33, h: 1.0, fill: { color: teal } });
  sl2.addText('¿Qué monitoreamos?', { x: 0.6, y: 0.2, w: 12, h: 0.6, fontFace: 'Calibri', fontSize: 28, color: 'FFFFFF', bold: true });
  sl2.addText('Seguimos en tiempo real las alertas de 8 fuentes oficiales y ciudadanas que cubren la Región de Valparaíso, con foco en Viña del Mar.', { x: 0.6, y: 1.3, w: 12, h: 0.8, fontFace: 'Calibri', fontSize: 18, color: MUNI_COLORS.black });
  const fuentes = [
    { icon: '🏛️', t: 'SENAPRED', d: 'Alertas oficiales' },
    { icon: '🌲', t: 'CONAF / COGRID', d: 'Incendios satelitales' },
    { icon: '🌊', t: 'SHOA', d: 'Mareas y marejadas' },
    { icon: '⚓', t: 'Guardiamarina', d: 'Operaciones marítimas' },
    { icon: '🚒', t: 'CBV2', d: 'Bomberos de Viña' },
    { icon: '👮', t: 'Carabineros', d: 'Vialidad y orden público' },
    { icon: '📻', t: 'Radios', d: 'Reportes ciudadanos' },
    { icon: '🏛️', t: 'Muni - DES', d: 'Emergencia y Seguridad' },
  ];
  fuentes.forEach((f, i) => {
    const col = i % 4; const row = Math.floor(i / 4);
    const x = 0.6 + col * 3.1; const y = 2.4 + row * 1.9;
    sl2.addShape('roundRect', { x, y, w: 2.8, h: 1.6, fill: { color: cream }, line: { color: teal, width: 1 }, rectRadius: 0.1 });
    sl2.addText(f.icon, { x, y: y + 0.1, w: 2.8, h: 0.6, align: 'center', fontSize: 28 });
    sl2.addText(f.t, { x, y: y + 0.7, w: 2.8, h: 0.4, align: 'center', fontSize: 14, bold: true, color: teal });
    sl2.addText(f.d, { x, y: y + 1.05, w: 2.8, h: 0.4, align: 'center', fontSize: 11, color: MUNI_COLORS.slate });
  });

  // Slide 3: Cifras clave (big numbers)
  const sl3 = pptx.addSlide();
  sl3.background = { color: cream };
  sl3.addShape('rect', { x: 0, y: 0, w: 13.33, h: 1.0, fill: { color: teal } });
  sl3.addText('Cifras clave del período', { x: 0.6, y: 0.2, w: 12, h: 0.6, fontFace: 'Calibri', fontSize: 28, color: 'FFFFFF', bold: true });
  const kpis = [
    { label: 'Alertas totales', value: s.total, color: teal },
    { label: 'Activas (24h)', value: s.activas24h, color: amber },
    { label: 'Alta severidad', value: s.altaSeveridad, color: MUNI_COLORS.red },
    { label: 'Fichas de Registro de Operativo', value: s.fichasCount, color: MUNI_COLORS.emerald },
  ];
  kpis.forEach((k, i) => {
    const x = 0.6 + i * 3.1;
    sl3.addShape('roundRect', { x, y: 1.5, w: 2.8, h: 2.8, fill: { color: k.color }, rectRadius: 0.15 });
    sl3.addText(String(k.value), { x, y: 1.9, w: 2.8, h: 1.6, align: 'center', valign: 'middle', fontSize: 64, bold: true, color: 'FFFFFF' });
    sl3.addText(k.label, { x, y: 3.5, w: 2.8, h: 0.6, align: 'center', fontSize: 16, color: 'FFFFFF' });
  });
  sl3.addText('Estos números reflejan el total de alertas registradas en el sistema durante el período de monitoreo.', { x: 0.6, y: 4.8, w: 12, h: 0.6, align: 'center', fontSize: 14, color: MUNI_COLORS.slate, italic: true });

  // Slide 4: Resumen ejecutivo
  const sl4 = pptx.addSlide();
  sl4.background = { color: 'FFFFFF' };
  sl4.addShape('rect', { x: 0, y: 0, w: 13.33, h: 1.0, fill: { color: teal } });
  sl4.addText('Resumen ejecutivo', { x: 0.6, y: 0.2, w: 12, h: 0.6, fontFace: 'Calibri', fontSize: 28, color: 'FFFFFF', bold: true });
  sl4.addShape('roundRect', { x: 0.6, y: 1.3, w: 12.1, h: 5.6, fill: { color: cream }, line: { color: teal, width: 1 }, rectRadius: 0.1 });
  sl4.addText(narrative.resumen, { x: 0.9, y: 1.5, w: 11.5, h: 5.2, fontSize: 16, color: MUNI_COLORS.black, valign: 'top', lineSpacingMultiple: 1.3 });

  // Slide 5: Alertas por fuente
  const sl5 = pptx.addSlide();
  sl5.background = { color: 'FFFFFF' };
  sl5.addShape('rect', { x: 0, y: 0, w: 13.33, h: 1.0, fill: { color: teal } });
  sl5.addText('Alertas por fuente emisora', { x: 0.6, y: 0.2, w: 12, h: 0.6, fontFace: 'Calibri', fontSize: 28, color: 'FFFFFF', bold: true });
  // Barras horizontales
  const maxSource = Math.max(...s.bySource.map((x) => x.count), 1);
  s.bySource.slice(0, 8).forEach((src, i) => {
    const y = 1.4 + i * 0.55;
    const w = (src.count / maxSource) * 7.5;
    sl5.addText(SOURCE_LABELS[src.source] ?? src.source, { x: 0.6, y, w: 4.5, h: 0.4, fontSize: 12, color: MUNI_COLORS.black, valign: 'middle' });
    sl5.addShape('rect', { x: 5.2, y, w, h: 0.4, fill: { color: i % 2 ? amber : teal } });
    sl5.addText(String(src.count), { x: 5.2 + w + 0.1, y, w: 1, h: 0.4, fontSize: 12, bold: true, color: MUNI_COLORS.tealDark, valign: 'middle' });
  });

  // Slide 6: Tipos de eventos
  const sl6 = pptx.addSlide();
  sl6.background = { color: 'FFFFFF' };
  sl6.addShape('rect', { x: 0, y: 0, w: 13.33, h: 1.0, fill: { color: teal } });
  sl6.addText('Tipos de eventos monitoreados', { x: 0.6, y: 0.2, w: 12, h: 0.6, fontFace: 'Calibri', fontSize: 28, color: 'FFFFFF', bold: true });
  sl6.addText(narrative.analisisCategorias, { x: 0.6, y: 1.3, w: 12, h: 1.8, fontSize: 14, color: MUNI_COLORS.black, lineSpacingMultiple: 1.3 });
  const catColors = [MUNI_COLORS.red, MUNI_COLORS.cyan, MUNI_COLORS.teal, MUNI_COLORS.orange, MUNI_COLORS.emerald, MUNI_COLORS.amber];
  const maxCat = Math.max(...s.byCategory.map((x) => x.count), 1);
  s.byCategory.slice(0, 6).forEach((cat, i) => {
    const y = 3.4 + i * 0.55;
    const w = (cat.count / maxCat) * 7.5;
    sl6.addText(cat.category, { x: 0.6, y, w: 4.5, h: 0.4, fontSize: 12, valign: 'middle' });
    sl6.addShape('rect', { x: 5.2, y, w, h: 0.4, fill: { color: catColors[i] ?? MUNI_COLORS.slate } });
    sl6.addText(String(cat.count), { x: 5.2 + w + 0.1, y, w: 1, h: 0.4, fontSize: 12, bold: true, valign: 'middle' });
  });

  // Slide 7: Mareas y costa
  const sl7 = pptx.addSlide();
  sl7.background = { color: 'FFFFFF' };
  sl7.addShape('rect', { x: 0, y: 0, w: 13.33, h: 1.0, fill: { color: MUNI_COLORS.cyan } });
  sl7.addText('Mareas y costa (SHOA)', { x: 0.6, y: 0.2, w: 12, h: 0.6, fontFace: 'Calibri', fontSize: 28, color: 'FFFFFF', bold: true });
  sl7.addText(narrative.mareas, { x: 0.6, y: 1.3, w: 12, h: 2.2, fontSize: 14, color: MUNI_COLORS.black, lineSpacingMultiple: 1.3 });
  if (s.byTide.length) {
    const tideColors: Record<string, string> = { ALTA: MUNI_COLORS.cyan, MEDIA: '67E8F9', BAJA: 'CFFAFE' };
    s.byTide.forEach((t, i) => {
      const x = 0.6 + i * 4;
      const color = tideColors[t.tideLevel ?? ''] ?? MUNI_COLORS.slate;
      sl7.addShape('roundRect', { x, y: 4.0, w: 3.6, h: 2.2, fill: { color }, rectRadius: 0.15 });
      sl7.addText(`Marea\n${(t.tideLevel ?? '').toLowerCase()}`, { x, y: 4.2, w: 3.6, h: 1.0, align: 'center', valign: 'middle', fontSize: 22, bold: true, color: 'FFFFFF', lineSpacingMultiple: 1.1 });
      sl7.addText(`${t.count} alertas`, { x, y: 5.3, w: 3.6, h: 0.6, align: 'center', fontSize: 18, color: 'FFFFFF' });
    });
  }

  // Slide 8: Fichas de Registro de Operativo
  const sl8 = pptx.addSlide();
  sl8.background = { color: 'FFFFFF' };
  sl8.addShape('rect', { x: 0, y: 0, w: 13.33, h: 1.0, fill: { color: MUNI_COLORS.amberDark } });
  sl8.addText('Fichas de Registro de Operativo (SENAPRED)', { x: 0.6, y: 0.2, w: 12, h: 0.6, fontFace: 'Calibri', fontSize: 28, color: 'FFFFFF', bold: true });
  sl8.addText([
    { text: 'Las fichas de registro de operativo son el registro obligatorio de cada emergencia declarada, conforme al DS 140. ', options: { fontSize: 16, color: MUNI_COLORS.black } },
    { text: `Hay ${data.fichasCount} fichas registradas`, options: { fontSize: 16, color: teal, bold: true } },
    { text: `, de las cuales `, options: { fontSize: 16, color: MUNI_COLORS.black } },
    { text: `${data.fichasAbiertas} están abiertas`, options: { fontSize: 16, color: MUNI_COLORS.red, bold: true } },
    { text: ' y requieren cierre o actualización.', options: { fontSize: 16, color: MUNI_COLORS.black } },
  ], { x: 0.6, y: 1.3, w: 12, h: 1.4, lineSpacingMultiple: 1.3 });
  if (data.fichas.length) {
    const rows: PptxGenJS.TableRow[] = [
      { text: 'N° Ficha', options: { bold: true, color: 'FFFFFF', fill: { color: MUNI_COLORS.amberDark } } },
      { text: 'Fecha', options: { bold: true, color: 'FFFFFF', fill: { color: MUNI_COLORS.amberDark } } },
      { text: 'Nivel', options: { bold: true, color: 'FFFFFF', fill: { color: MUNI_COLORS.amberDark } } },
      { text: 'Estado', options: { bold: true, color: 'FFFFFF', fill: { color: MUNI_COLORS.amberDark } } },
      { text: 'Sector', options: { bold: true, color: 'FFFFFF', fill: { color: MUNI_COLORS.amberDark } } },
    ];
    const tblRows: PptxGenJS.TableRow[] = [rows];
    data.fichas.slice(0, 7).forEach((f) => {
      tblRows.push([
        { text: f.fichaNumber }, { text: new Date(f.createdAt).toLocaleDateString('es-CL') },
        { text: f.level }, { text: f.status }, { text: f.zone ?? f.address ?? '' },
      ]);
    });
    sl8.addTable(tblRows, { x: 0.6, y: 3.0, w: 12.1, colW: [2, 1.8, 1.5, 1.5, 5.3], fontSize: 11, border: { type: 'solid', color: MUNI_COLORS.tealLight } });
  }

  // Slide 9: Cumplimiento legal
  const sl9 = pptx.addSlide();
  sl9.background = { color: 'FFFFFF' };
  sl9.addShape('rect', { x: 0, y: 0, w: 13.33, h: 1.0, fill: { color: MUNI_COLORS.slate } });
  sl9.addText('Marco legal y cumplimiento', { x: 0.6, y: 0.2, w: 12, h: 0.6, fontFace: 'Calibri', fontSize: 28, color: 'FFFFFF', bold: true });
  sl9.addShape('roundRect', { x: 0.6, y: 1.3, w: 12.1, h: 5.6, fill: { color: cream }, line: { color: MUNI_COLORS.slate, width: 1 }, rectRadius: 0.1 });
  sl9.addText(narrative.cumplimiento, { x: 0.9, y: 1.5, w: 11.5, h: 5.2, fontSize: 15, color: MUNI_COLORS.black, valign: 'top', lineSpacingMultiple: 1.3 });

  // Slide 10: Conclusiones
  const sl10 = pptx.addSlide();
  sl10.background = { color: cream };
  sl10.addShape('rect', { x: 0, y: 0, w: 13.33, h: 1.0, fill: { color: teal } });
  sl10.addText('Conclusiones y próximos pasos', { x: 0.6, y: 0.2, w: 12, h: 0.6, fontFace: 'Calibri', fontSize: 28, color: 'FFFFFF', bold: true });
  sl10.addShape('roundRect', { x: 0.6, y: 1.3, w: 12.1, h: 5.6, fill: { color: 'FFFFFF' }, line: { color: teal, width: 1 }, rectRadius: 0.1 });
  sl10.addText(narrative.conclusiones, { x: 0.9, y: 1.5, w: 11.5, h: 5.2, fontSize: 16, color: MUNI_COLORS.black, valign: 'top', lineSpacingMultiple: 1.3 });
  sl10.addText('CEOP Regional · CEOP Regional', { x: 0.6, y: 7.0, w: 12, h: 0.4, align: 'center', fontSize: 12, color: MUNI_COLORS.slateLight, italic: true });

  const buffer = (await pptx.write({ outputType: 'nodebuffer' })) as Buffer;
  const filename = `Presentacion-CEOP-Vina-del-Mar_${new Date().toISOString().slice(0, 10)}.pptx`;
  return new Response(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  });
}
