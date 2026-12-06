import PDFDocument from 'pdfkit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const BLUE = { primary: '#2B5797', dark: '#1a3a5c', medium: '#4A90D9', light: '#D6E4F0', text: '#333333', muted: '#8A9BB0' };

export async function GET() {
  return new Promise<Response>((resolve) => {
    const doc = new PDFDocument({ size: 'LETTER', margin: 55, bufferPages: true });
    const chunks: Buffer[] = [];
    doc.on('data', (b: Buffer) => chunks.push(b));
    doc.on('end', () => {
      resolve(new Response(Buffer.concat(chunks), {
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': 'attachment; filename="Presupuesto-y-Contrato-CEOP-Regional.pdf"',
        },
      }));
    });

    const W = doc.page.width;
    const h = (t: string) => { doc.fillColor(BLUE.medium).rect(55, doc.y, 5, 16).fill(); doc.fillColor(BLUE.dark).fontSize(13).font('Helvetica-Bold').text(t, 65, doc.y, { spaceAfter: 6 }); doc.moveDown(0.6); };
    const p = (t: string) => { doc.fillColor(BLUE.text).fontSize(10).font('Helvetica').text(t, { width: W - 110, align: 'justify', lineGap: 3 }); doc.moveDown(0.3); };
    const bullet = (t: string) => { doc.fillColor(BLUE.medium).font('Helvetica-Bold').text('• ', { continued: true }); doc.fillColor(BLUE.text).font('Helvetica').text(t, { width: W - 120 }); doc.moveDown(0.2); };
    const spacer = () => doc.moveDown(0.5);

    // PRESUPUESTO PLAN BASICO
    doc.rect(0, 0, W, 170).fill(BLUE.primary);
    doc.rect(0, 170, W, 5).fill(BLUE.medium);
    doc.fillColor('#FFFFFF').fontSize(28).font('Helvetica-Bold').text('PRESUPUESTO', 55, 50, { align: 'center' });
    doc.fontSize(20).fillColor('#D6E4F0').text('Plan Basico — $8.000.000', 55, 85, { align: 'center' });
    doc.fontSize(12).text('Sistema CEOP Regional — Centro de Operaciones de Emergencias', 55, 115, { align: 'center' });
    doc.fontSize(10).fillColor('#A0B4D0').text('VeltrixIntegra · Ecosistema Digital 360 · 2026', 55, 140, { align: 'center' });

    doc.moveDown(3);
    h('1. DETALLE DEL PRESUPUESTO — PLAN BASICO');
    p('Sistema de monitoreo de emergencias en tiempo real para la Region de Valparaiso, con dashboard, mapa georreferencial, alertas multi-fuente, exportaciones profesionales y cumplimiento legal.');

    const items8 = [
      ['Desarrollo dashboard + UI responsive', '$2.000.000'],
      ['Backend + API REST + base de datos', '$1.500.000'],
      ['Mapa georreferencial (Leaflet)', '$600.000'],
      ['Sistema de alertas en tiempo real (SSE)', '$500.000'],
      ['Integracion de fuentes oficiales (scrapers)', '$700.000'],
      ['Exportaciones (Excel/Word/PPTX/PDF)', '$500.000'],
      ['Fichas de Registro de Operativo', '$400.000'],
      ['Auditoria de ciberseguridad basica', '$500.000'],
      ['Cumplimiento legal (SENAPRED, datos, ciberseguridad)', '$300.000'],
      ['Documentacion + manual de uso', '$200.000'],
      ['Deploy en Vercel + Neon (cloud)', '$300.000'],
      ['Capacitacion (impartida por el cliente)', '$0'],
      ['Mantenimiento 90 dias (correccion de errores)', '$0'],
    ];
    let y = doc.y;
    doc.rect(55, y, W - 110, 20).fill(BLUE.primary);
    doc.fillColor('#FFFFFF').fontSize(9).font('Helvetica-Bold').text('ITEM', 62, y + 6, { width: 350 });
    doc.text('VALOR', 420, y + 6, { width: 80, align: 'right' });
    doc.moveDown(1.2);
    for (const [item, valor] of items8) {
      doc.fillColor(BLUE.text).fontSize(9).font('Helvetica').text(item, 62, doc.y, { width: 350 });
      doc.text(valor, 420, doc.y, { width: 80, align: 'right' });
      doc.moveDown(0.35);
    }
    doc.moveDown(0.2);
    doc.rect(55, doc.y, W - 110, 22).fill(BLUE.dark);
    doc.fillColor('#FFFFFF').fontSize(11).font('Helvetica-Bold').text('TOTAL PLAN BASICO', 62, doc.y + 6, { width: 350 });
    doc.text('$8.000.000', 420, doc.y + 6, { width: 80, align: 'right' });
    doc.moveDown(2);

    h('2. CONDICIONES DEL PLAN BASICO');
    bullet('Mantenimiento de 90 dias: correccion de errores y bugs del sistema.');
    bullet('Capacitacion: impartida por el cliente (VeltrixIntegra no incluye capacitacion).');
    bullet('Hosting: Vercel + Neon (gratuitos en tier inicial). El cliente no paga hosting mensual.');
    bullet('Servidor en la nube: la pagina no se cae si falla un equipo local.');
    bullet('Soporte por email: veltrixintegra@gmail.com');
    bullet('Plazo de entrega: 15 dias habiles.');
    bullet('Forma de pago: 50% inicio, 50% contra entrega.');

    // PRESUPUESTO PLAN FULL
    doc.addPage();
    doc.rect(0, 0, W, 170).fill(BLUE.dark);
    doc.rect(0, 170, W, 5).fill(BLUE.medium);
    doc.fillColor('#FFFFFF').fontSize(28).font('Helvetica-Bold').text('PRESUPUESTO', 55, 50, { align: 'center' });
    doc.fontSize(20).fillColor('#D6E4F0').text('Plan Full — $12.000.000', 55, 85, { align: 'center' });
    doc.fontSize(12).text('Sistema CEOP Regional + Mantenimiento Anual + Capacitacion', 55, 115, { align: 'center' });
    doc.fontSize(10).fillColor('#A0B4D0').text('VeltrixIntegra · Ecosistema Digital 360 · 2026', 55, 140, { align: 'center' });

    doc.moveDown(3);
    h('3. DETALLE DEL PRESUPUESTO — PLAN FULL');
    p('Incluye todo lo del Plan Basico, mas mantenimiento anual completo, capacitacion presencial/virtual, monitoreo con inteligencia artificial y servidor dedicado en la nube.');

    const items12 = [
      ['Desarrollo dashboard + UI responsive', '$2.000.000'],
      ['Backend + API REST + base de datos PostgreSQL', '$1.500.000'],
      ['Mapa georreferencial interactivo', '$600.000'],
      ['Sistema de alertas en tiempo real (SSE)', '$500.000'],
      ['Integracion de fuentes oficiales + prensa regional', '$800.000'],
      ['Exportaciones profesionales (Excel/Word/PPTX/PDF)', '$500.000'],
      ['Fichas de Registro de Operativo + links oficiales', '$400.000'],
      ['Auditoria de ciberseguridad completa (ISO 27001)', '$700.000'],
      ['Cumplimiento legal (11 leyes verificadas)', '$300.000'],
      ['Sistema de verificacion con IA (falsas vs reales)', '$600.000'],
      ['Backend automatizado (instrumentation + escaneos)', '$400.000'],
      ['Documentacion + manual + instructivos', '$300.000'],
      ['Deploy en Vercel Pro + Neon (servidor dedicado)', '$500.000'],
      ['Capacitacion presencial/virtual (8 horas)', '$500.000'],
      ['Mantenimiento anual completo (SLA)', '$1.200.000'],
      ['Monitoreo con IA + respaldos automaticos', '$600.000'],
      ['Garantia de disponibilidad (99.9%)', '$0'],
    ];
    y = doc.y;
    doc.rect(55, y, W - 110, 20).fill(BLUE.dark);
    doc.fillColor('#FFFFFF').fontSize(9).font('Helvetica-Bold').text('ITEM', 62, y + 6, { width: 350 });
    doc.text('VALOR', 420, y + 6, { width: 80, align: 'right' });
    doc.moveDown(1.2);
    for (const [item, valor] of items12) {
      doc.fillColor(BLUE.text).fontSize(9).font('Helvetica').text(item, 62, doc.y, { width: 350 });
      doc.text(valor, 420, doc.y, { width: 80, align: 'right' });
      doc.moveDown(0.35);
    }
    doc.moveDown(0.2);
    doc.rect(55, doc.y, W - 110, 22).fill(BLUE.dark);
    doc.fillColor('#FFFFFF').fontSize(11).font('Helvetica-Bold').text('TOTAL PLAN FULL', 62, doc.y + 6, { width: 350 });
    doc.text('$12.000.000', 420, doc.y + 6, { width: 80, align: 'right' });
    doc.moveDown(2);

    h('4. CONDICIONES DEL PLAN FULL');
    bullet('Mantenimiento anual completo: correccion de errores, actualizaciones, nuevas funciones.');
    bullet('Capacitacion presencial o virtual: 8 horas (2 sesiones de 4 horas).');
    bullet('Monitoreo con Inteligencia Artificial: el sistema se auto-repara y auto-escala.');
    bullet('Servidor dedicado en la nube: si un equipo local falla, la pagina sigue funcionando.');
    bullet('Garantia de disponibilidad 99.9%: maximo 8 horas de indisponibilidad al ano.');
    bullet('Respaldos automaticos diarios de la base de datos.');
    bullet('VeltrixIntegra es responsable exclusivo del mantenimiento del servidor.');
    bullet('Soporte prioritario: respuesta en menos de 4 horas habiles.');
    bullet('Plazo de entrega: 20 dias habiles.');
    bullet('Forma de pago: 40% inicio, 30% contra entrega, 30% a 60 dias.');

    // CONTRATO PLAN BASICO
    doc.addPage();
    doc.rect(0, 0, W, 60).fill(BLUE.primary);
    doc.fillColor('#FFFFFF').fontSize(18).font('Helvetica-Bold').text('CONTRATO DE SERVICIOS — PLAN BASICO', 55, 22, { align: 'center' });
    doc.moveDown(3);

    h('CLAUSULA PRIMERA: OBJETO');
    p('VeltrixIntegra, representada por Claudio Urbina Vargas, se compromete a desarrollar, implementar y desplegar el sistema "CEOP Regional" — Centro de Operaciones de Emergencias para la Region de Valparaiso.');
    h('CLAUSULA SEGUNDA: MONTO');
    p('El monto total del contrato es de $8.000.000 (ocho millones de pesos chilenos), IVA incluido. Forma de pago: 50% ($4.000.000) al inicio del proyecto, 50% ($4.000.000) contra entrega.');
    h('CLAUSULA TERCERA: PLAZO DE ENTREGA');
    p('El plazo de entrega es de 15 dias habiles contados desde la fecha de firma del contrato y recepcion del pago inicial.');
    h('CLAUSULA CUARTA: MANTENIMIENTO');
    p('VeltrixIntegra ofrece 90 dias de mantenimiento posterior a la entrega. Incluye exclusivamente correccion de errores y bugs del codigo entregado.');
    h('CLAUSULA QUINTA: CAPACITACION');
    p('La capacitacion del personal operativo sera responsabilidad exclusiva del cliente. VeltrixIntegra entrega documentacion escrita (manual de uso en PDF).');
    h('CLAUSULA SEXTA: INFRAESTRUCTURA');
    p('El sistema se despliega en servidor cloud (Vercel + Neon). La pagina no se cae si un equipo local falla.');
    h('CLAUSULA SEPTIMA: PROPIEDAD INTELECTUAL');
    p('El codigo fuente se entrega al cliente mediante repositorio GitHub. El cliente recibe todos los derechos de uso y modificacion.');
    h('CLAUSULA OCTAVA: CONFIDENCIALIDAD Y DATOS');
    p('VeltrixIntegra no accede a los datos operacionales del sistema una vez entregado. Los datos personales estan protegidos por Ley 19.628.');
    h('CLAUSULA NOVENA: RESOLUCION DE CONFLICTOS');
    p('Las diferencias se resolveran preferentemente mediante negociacion directa. En caso de no acuerdo, tribunales de Valparaiso.');

    // CONTRATO PLAN FULL
    doc.addPage();
    doc.rect(0, 0, W, 60).fill(BLUE.dark);
    doc.fillColor('#FFFFFF').fontSize(18).font('Helvetica-Bold').text('CONTRATO DE SERVICIOS — PLAN FULL', 55, 22, { align: 'center' });
    doc.moveDown(3);

    h('CLAUSULA PRIMERA: OBJETO');
    p('VeltrixIntegra se compromete a desarrollar, implementar, desplegar y mantener por un ano el sistema "CEOP Regional", con monitoreo basado en IA, servidor cloud dedicado y capacitacion.');
    h('CLAUSULA SEGUNDA: MONTO');
    p('El monto total es de $12.000.000 (doce millones de pesos), IVA incluido. Pago: 40% inicio, 30% contra entrega, 30% a 60 dias.');
    h('CLAUSULA TERCERA: PLAZO');
    p('20 dias habiles desde la firma y recepcion del pago inicial.');
    h('CLAUSULA CUARTA: MANTENIMIENTO ANUAL');
    p('365 dias de mantenimiento completo: correccion de errores, actualizaciones, nuevas funciones (hasta 4 al ano), monitoreo con IA, respaldos diarios.');
    h('CLAUSULA QUINTA: DISPONIBILIDAD');
    p('Servidor cloud dedicado. Garantia 99.9% (maximo 8 horas de indisponibilidad al ano). VeltrixIntegra mantiene el servidor.');
    h('CLAUSULA SEXTA: CAPACITACION');
    p('8 horas de capacitacion (2 sesiones de 4 horas), presencial o virtual.');
    h('CLAUSULA SEPTIMA: IA');
    p('Monitoreo con IA: verifica alertas reales vs falsas, escanea fuentes oficiales, genera reportes automaticos.');
    h('CLAUSULA OCTAVA: PROPIEDAD INTELECTUAL');
    p('Codigo fuente entregado via GitHub. Cliente recibe derechos de uso y modificacion.');
    h('CLAUSULA NOVENA: DATOS');
    p('VeltrixIntegra no accede a datos operacionales. Cumple Ley 19.628, Ley 21.663, Ley 21.364 e ISO 27001.');
    h('CLAUSULA DECIMA: RESOLUCION');
    p('Arbitraje ante Camara de Comercio de Valparaiso.');
    h('CLAUSULA UNDECIMA: VIGENCIA');
    p('12 meses desde la entrega. Renovable.');

    spacer();
    doc.moveDown(2);
    const fy = doc.y + 40;
    doc.fillColor(BLUE.text).fontSize(10).font('Helvetica');
    doc.text('___________________________', 80, fy, { width: 200, align: 'center' });
    doc.text('VeltrixIntegra', 80, fy + 15, { width: 200, align: 'center' });
    doc.text('Claudio Urbina Vargas', 80, fy + 28, { width: 200, align: 'center' });
    doc.text('___________________________', 320, fy, { width: 200, align: 'center' });
    doc.text('El Cliente', 320, fy + 15, { width: 200, align: 'center' });

    const pages = doc.bufferedPageCount;
    for (let i = 0; i < pages; i++) {
      doc.switchToPage(i);
      doc.fillColor(BLUE.muted).fontSize(7).font('Helvetica-Oblique')
        .text(`VeltrixIntegra  |  Las Acacias 450, Villa Alemana  |  veltrixintegra@gmail.com  |  pag. ${i + 1}/${pages}`, 55, doc.page.height - 30, { align: 'center', width: W - 110 });
    }
    doc.end();
  });
}