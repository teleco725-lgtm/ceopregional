import PDFDocument from 'pdfkit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const BLUE = { primary: '#2B5797', dark: '#1a3a5c', medium: '#4A90D9', light: '#D6E4F0', text: '#333333', muted: '#8A9BB0' };
const c = (hex: string) => hex.replace('#', '');

export async function GET() {
  const url = new URL('http://localhost');
  // Query param: plan=basic (8M) o plan=full (12M) o contract=basic o contract=full
  // Por defecto genera ambos presupuestos + contrato full
  return new Promise<Response>((resolve) => {
    const doc = new PDFDocument({ size: 'LETTER', margin: 55, bufferPages: true });
    const chunks: Buffer[] = [];
    doc.on('data', (b: Buffer) => chunks.push(b));
    doc.on('end', () => {
      resolve(new Response(Buffer.concat(chunks), {
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': 'attachment; filename="Presupuesto-y-Contrato-COEP-Regional.pdf"',
        },
      }));
    });

    const W = doc.page.width;
    const h = (t: string) => { doc.fillColor(BLUE.medium).rect(55, doc.y, 5, 16).fill(); doc.fillColor(BLUE.dark).fontSize(13).font('Helvetica-Bold').text(t, 65, doc.y, { spaceAfter: 6 }); doc.moveDown(0.6); };
    const p = (t: string) => { doc.fillColor(BLUE.text).fontSize(10).font('Helvetica').text(t, { width: W - 110, align: 'justify', lineGap: 3 }); doc.moveDown(0.3); };
    const bullet = (t: string) => { doc.fillColor(BLUE.medium).font('Helvetica-Bold').text('• ', { continued: true }); doc.fillColor(BLUE.text).font('Helvetica').text(t, { width: W - 120 }); doc.moveDown(0.2); };
    const spacer = () => doc.moveDown(0.5);

    // ==========================================
    // PÁGINA 1-2: PRESUPUESTO PLAN BÁSICO ($8M)
    // ==========================================
    // Portada
    doc.rect(0, 0, W, 170).fill(BLUE.primary);
    doc.rect(0, 170, W, 5).fill(BLUE.medium);
    doc.fillColor('#FFFFFF').fontSize(28).font('Helvetica-Bold').text('PRESUPUESTO', 55, 50, { align: 'center' });
    doc.fontSize(20).fillColor('#D6E4F0').text('Plan Básico — $8.000.000', 55, 85, { align: 'center' });
    doc.fontSize(12).text('Sistema COEP Regional — Centro de Operaciones de Emergencias', 55, 115, { align: 'center' });
    doc.fontSize(10).fillColor('#A0B4D0').text('VeltrixIntegra · Ecosistema Digital 360 · 2026', 55, 140, { align: 'center' });

    doc.moveDown(3);
    h('1. DETALLE DEL PRESUPUESTO — PLAN BÁSICO');
    p('Sistema de monitoreo de emergencias en tiempo real para la Región de Valparaíso, con dashboard, mapa georreferencial, alertas multi-fuente, exportaciones profesionales y cumplimiento legal.');

    // Tabla de items
    const items8 = [
      ['Desarrollo dashboard + UI responsive', '$2.000.000'],
      ['Backend + API REST + base de datos', '$1.500.000'],
      ['Mapa georreferencial (Leaflet)', '$600.000'],
      ['Sistema de alertas en tiempo real (SSE)', '$500.000'],
      ['Integración de fuentes oficiales (scrapers)', '$700.000'],
      ['Exportaciones (Excel/Word/PPTX/PDF)', '$500.000'],
      ['Fichas de Registro de Operativo', '$400.000'],
      ['Auditoría de ciberseguridad básica', '$500.000'],
      ['Cumplimiento legal (SENAPRED, datos, ciberseguridad)', '$300.000'],
      ['Documentación + manual de uso', '$200.000'],
      ['Deploy en Vercel + Neon (cloud)', '$300.000'],
      ['Capacitación (impartida por el cliente)', '$0'],
      ['Mantenimiento 90 días (corrección de errores)', '$0'],
    ];
    // Header tabla
    let y = doc.y;
    doc.rect(55, y, W - 110, 20).fill(BLUE.primary);
    doc.fillColor('#FFFFFF').fontSize(9).font('Helvetica-Bold').text('ITEM', 62, y + 6, { width: 350 });
    doc.text('VALOR', 420, y + 6, { width: 80, align: 'right' });
    doc.moveDown(1.2);
    let total8 = 0;
    for (const [item, valor] of items8) {
      const num = parseInt(valor.replace(/[^0-9]/g, ''));
      total8 += num;
      doc.fillColor(BLUE.text).fontSize(9).font('Helvetica').text(item, 62, doc.y, { width: 350 });
      doc.text(valor, 420, doc.y, { width: 80, align: 'right' });
      doc.moveDown(0.35);
    }
    // Total
    doc.moveDown(0.2);
    doc.rect(55, doc.y, W - 110, 22).fill(BLUE.dark);
    doc.fillColor('#FFFFFF').fontSize(11).font('Helvetica-Bold').text('TOTAL PLAN BÁSICO', 62, doc.y + 6, { width: 350 });
    doc.text('$8.000.000', 420, doc.y + 6, { width: 80, align: 'right' });
    doc.moveDown(2);

    h('2. CONDICIONES DEL PLAN BÁSICO');
    bullet('Mantenimiento de 90 días: corrección de errores y bugs del sistema.');
    bullet('Capacitación: impartida por el cliente (VeltrixIntegra no incluye capacitación).');
    bullet('Hosting: Vercel + Neon (gratuitos en tier inicial). El cliente no paga hosting mensual.');
    bullet('Servidor en la nube: la página no se cae si falla un equipo local.');
    bullet('Soporte por email: veltrixintegra@gmail.com');
    bullet('Plazo de entrega: 15 días hábiles.');
    bullet('Forma de pago: 50% inicio, 50% contra entrega.');

    // ==========================================
    // PÁGINA 3-4: PRESUPUESTO PLAN FULL ($12M)
    // ==========================================
    doc.addPage();
    doc.rect(0, 0, W, 170).fill(BLUE.dark);
    doc.rect(0, 170, W, 5).fill(BLUE.medium);
    doc.fillColor('#FFFFFF').fontSize(28).font('Helvetica-Bold').text('PRESUPUESTO', 55, 50, { align: 'center' });
    doc.fontSize(20).fillColor('#D6E4F0').text('Plan Full — $12.000.000', 55, 85, { align: 'center' });
    doc.fontSize(12).text('Sistema COEP Regional + Mantenimiento Anual + Capacitación', 55, 115, { align: 'center' });
    doc.fontSize(10).fillColor('#A0B4D0').text('VeltrixIntegra · Ecosistema Digital 360 · 2026', 55, 140, { align: 'center' });

    doc.moveDown(3);
    h('3. DETALLE DEL PRESUPUESTO — PLAN FULL');
    p('Incluye todo lo del Plan Básico, más mantenimiento anual completo, capacitación presencial/virtual, monitoreo con inteligencia artificial y servidor dedicado en la nube.');

    const items12 = [
      ['Desarrollo dashboard + UI responsive', '$2.000.000'],
      ['Backend + API REST + base de datos PostgreSQL', '$1.500.000'],
      ['Mapa georreferencial interactivo', '$600.000'],
      ['Sistema de alertas en tiempo real (SSE)', '$500.000'],
      ['Integración de fuentes oficiales + prensa regional', '$800.000'],
      ['Exportaciones profesionales (Excel/Word/PPTX/PDF)', '$500.000'],
      ['Fichas de Registro de Operativo + links oficiales', '$400.000'],
      ['Auditoría de ciberseguridad completa (ISO 27001)', '$700.000'],
      ['Cumplimiento legal (11 leyes verificadas)', '$300.000'],
      ['Sistema de verificación con IA (falsas vs reales)', '$600.000'],
      ['Backend automatizado (instrumentation + escaneos)', '$400.000'],
      ['Documentación + manual + instructivos', '$300.000'],
      ['Deploy en Vercel Pro + Neon (servidor dedicado)', '$500.000'],
      ['Capacitación presencial/virtual (8 horas)', '$500.000'],
      ['Mantenimiento anual completo (SLA)', '$1.200.000'],
      ['Monitoreo con IA + respaldos automáticos', '$600.000'],
      ['Garantía de disponibilidad (99.9%)', '$0'],
    ];
    y = doc.y;
    doc.rect(55, y, W - 110, 20).fill(BLUE.dark);
    doc.fillColor('#FFFFFF').fontSize(9).font('Helvetica-Bold').text('ITEM', 62, y + 6, { width: 350 });
    doc.text('VALOR', 420, y + 6, { width: 80, align: 'right' });
    doc.moveDown(1.2);
    let total12 = 0;
    for (const [item, valor] of items12) {
      const num = parseInt(valor.replace(/[^0-9]/g, ''));
      total12 += num;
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
    bullet('Mantenimiento anual completo: corrección de errores, actualizaciones, nuevas funciones.');
    bullet('Capacitación presencial o virtual: 8 horas (2 sesiones de 4 horas).');
    bullet('Monitoreo con Inteligencia Artificial: el sistema se auto-repara y auto-escala.');
    bullet('Servidor dedicado en la nube: si un equipo local falla, la página sigue funcionando.');
    bullet('Garantía de disponibilidad 99.9%: máximo 8 horas de indisponibilidad al año.');
    bullet('Respaldos automáticos diarios de la base de datos.');
    bullet('VeltrixIntegra es responsable exclusivo del mantenimiento del servidor.');
    bullet('Soporte prioritario: respuesta en menos de 4 horas hábiles.');
    bullet('Plazo de entrega: 20 días hábiles.');
    bullet('Forma de pago: 40% inicio, 30% contra entrega, 30% a 60 días.');

    // ==========================================
    // PÁGINA 5-7: CONTRATO PLAN BÁSICO ($8M)
    // ==========================================
    doc.addPage();
    doc.rect(0, 0, W, 60).fill(BLUE.primary);
    doc.fillColor('#FFFFFF').fontSize(18).font('Helvetica-Bold').text('CONTRATO DE SERVICIOS — PLAN BÁSICO', 55, 22, { align: 'center' });
    doc.moveDown(3);

    h('CLÁUSULA PRIMERA: OBJETO');
    p('VeltrixIntegra, representada por Claudio Urbina Vargas, se compromete a desarrollar, implementar y desplegar el sistema "COEP Regional" — Centro de Operaciones de Emergencias para la Región de Valparaíso, de acuerdo con las especificaciones técnicas detalladas en el presupuesto adjunto.');

    h('CLÁUSULA SEGUNDA: MONTO');
    p('El monto total del contrato es de $8.000.000 (ocho millones de pesos chilenos), IVA incluido. Forma de pago: 50% ($4.000.000) al inicio del proyecto, 50% ($4.000.000) contra entrega del sistema funcionando.');

    h('CLÁUSULA TERCERA: PLAZO DE ENTREGA');
    p('El plazo de entrega es de 15 días hábiles contados desde la fecha de firma del contrato y recepción del pago inicial. La entrega incluye el sistema funcionando en producción (Vercel + Neon cloud).');

    h('CLÁUSULA CUARTA: MANTENIMIENTO');
    p('VeltrixIntegra ofrece 90 días de mantenimiento posterior a la entrega, contados desde la fecha de recepción del sistema. El mantenimiento incluye exclusivamente: corrección de errores y bugs del código entregado. No incluye nuevas funcionalidades, cambios de diseño ni migración de datos.');

    h('CLÁUSULA QUINTA: CAPACITACIÓN');
    p('La capacitación del personal operativo será responsabilidad exclusiva del cliente. VeltrixIntegra entregará documentación escrita (manual de uso en PDF) y guía instructiva, pero no incluye sesiones de capacitación presenciales ni virtuales en este plan.');

    h('CLÁUSULA SEXTA: INFRAESTRUCTURA Y DISPONIBILIDAD');
    p('El sistema se despliega en servidor cloud (Vercel + Neon). Al estar en la nube, la página no se cae si un equipo local falla. El servidor opera de forma independiente al hardware del cliente. VeltrixIntegra no es responsable de cortes de servicio de los proveedores cloud (Vercel/Neon) ni de fallas de conectividad a internet del cliente.');

    h('CLÁUSULA SÉPTIMA: PROPIEDAD INTELECTUAL');
    p('El código fuente del sistema es entregado al cliente mediante repositorio GitHub. El cliente recibe todos los derechos de uso, modificación y distribución del software. VeltrixIntegra retiene el derecho de mencionar el proyecto en su portafolio.');

    h('CLÁUSULA OCTAVA: CONFIDENCIALIDAD Y DATOS');
    p('VeltrixIntegra no accede a los datos operacionales del sistema una vez entregado. La base de datos es propiedad exclusiva del cliente. Los datos personales de víctimas y damnificados están protegidos por la Ley 19.628. El sistema cumple con la Ley 21.663 (ciberseguridad) y el marco legal SENAPRED.');

    h('CLÁUSULA NOVENA: RESOLUCIÓN DE CONFLICTOS');
    p('Cualquier diferencia será resuelta preferentemente mediante negociación directa. En caso de no llegar a acuerdo, las partes se someten a la jurisdicción de los tribunales de Valparaíso.');

    spacer();
    doc.fillColor(BLUE.muted).fontSize(8).font('Helvetica-Oblique').text('VeltrixIntegra · Las Acacias 450 poniente paradero 12, Villa Alemana · veltrixintegra@gmail.com · 2026', { align: 'center' });

    // ==========================================
    // PÁGINA 8-10: CONTRATO PLAN FULL ($12M)
    // ==========================================
    doc.addPage();
    doc.rect(0, 0, W, 60).fill(BLUE.dark);
    doc.fillColor('#FFFFFF').fontSize(18).font('Helvetica-Bold').text('CONTRATO DE SERVICIOS — PLAN FULL', 55, 22, { align: 'center' });
    doc.moveDown(3);

    h('CLÁUSULA PRIMERA: OBJETO');
    p('VeltrixIntegra, representada por Claudio Urbina Vargas, se compromete a desarrollar, implementar, desplegar y mantener por el término de un año el sistema "COEP Regional" — Centro de Operaciones de Emergencias para la Región de Valparaíso, con monitoreo basado en Inteligencia Artificial, servidor cloud dedicado y capacitación al personal.');

    h('CLÁUSULA SEGUNDA: MONTO');
    p('El monto total del contrato es de $12.000.000 (doce millones de pesos chilenos), IVA incluido. Forma de pago: 40% ($4.800.000) al inicio, 30% ($3.600.000) contra entrega, 30% ($3.600.000) a 60 días de la entrega.');

    h('CLÁUSULA TERCERA: PLAZO DE ENTREGA');
    p('El plazo de entrega es de 20 días hábiles contados desde la firma del contrato y recepción del pago inicial. La entrega incluye el sistema funcionando en producción con servidor dedicado.');

    h('CLÁUSULA CUARTA: MANTENIMIENTO ANUAL COMPLETO');
    p('VeltrixIntegra ofrece 365 días de mantenimiento completo posterior a la entrega, contados desde la fecha de recepción. El mantenimiento incluye:');
    bullet('Corrección de errores y bugs del sistema.');
    bullet('Actualizaciones del sistema y dependencias.');
    bullet('Desarrollo de nuevas funcionalidades solicitadas (hasta 4 funciones adicionales al año).');
    bullet('Monitoreo proactivo con Inteligencia Artificial: el sistema detecta y reporta problemas automáticamente.');
    bullet('Respaldos automáticos diarios de la base de datos.');
    bullet('VeltrixIntegra es responsable exclusivo del mantenimiento del servidor y la disponibilidad del sistema.');

    h('CLÁUSULA QUINTA: DISPONIBILIDAD Y SERVIDOR');
    p('El sistema opera en servidor cloud dedicado (Vercel Pro + Neon). Al estar en la nube con Inteligencia Artificial, la página no se cae si un equipo local falla. VeltrixIntegra garantiza una disponibilidad del 99.9% (máximo 8 horas de indisponibilidad al año). La mantención del servidor es responsabilidad exclusiva de VeltrixIntegra, incluyendo actualizaciones de seguridad, monitoreo y escalabilidad automática.');

    h('CLÁUSULA SEXTA: CAPACITACIÓN');
    p('VeltrixIntegra incluye 8 horas de capacitación (2 sesiones de 4 horas), en modalidad presencial o virtual según preferencia del cliente. La capacitación cubre: uso del dashboard, registro de fichas de operativo, exportación de datos, interpretación del mapa, y manejo del sistema de verificación de alertas.');

    h('CLÁUSULA SÉPTIMA: INTELIGENCIA ARTIFICIAL');
    p('El sistema incluye monitoreo basado en Inteligencia Artificial que: verifica automáticamente cuáles alertas son reales vs falsas, escanea periódicamente fuentes oficiales de internet (SENAPRED, SHOA, CONAF, prensa regional), y genera reportes automáticos. La IA opera de forma autónoma sin intervención manual.');

    h('CLÁUSULA OCTAVA: PROPIEDAD INTELECTUAL');
    p('El código fuente se entrega al cliente mediante repositorio GitHub. El cliente recibe todos los derechos de uso y modificación. VeltrixIntegra retiene el derecho de mencionar el proyecto en su portafolio y mantiene la titularidad sobre los componentes de Inteligencia Artificial reutilizables.');

    h('CLÁUSULA NOVENA: CONFIDENCIALIDAD Y PROTECCIÓN DE DATOS');
    p('VeltrixIntegra no accede a datos operacionales una vez entregado. La base de datos es propiedad del cliente. Los datos personales están protegidos por Ley 19.628. El sistema cumple con Ley 21.663 (ciberseguridad), Ley 21.364 (SENAPRED) e ISO 27001. VeltrixIntegra mantiene auditoría de seguridad y bitácora de operaciones.');

    h('CLÁUSULA DÉCIMA: RESOLUCIÓN DE CONFLICTOS');
    p('Las diferencias se resolverán preferentemente mediante negociación directa. En caso de no acuerdo, las partes se someten a arbitraje ante la Cámara de Comercio de Valparaíso.');

    h('CLÁUSULA UNDÉCIMA: VIGENCIA');
    p('El contrato tiene vigencia de 12 meses desde la fecha de entrega. Al término del período, las partes pueden renovar el contrato de mantenimiento en términos a convenir.');

    spacer();
    // Firmas
    doc.moveDown(2);
    doc.fillColor(BLUE.text).fontSize(10).font('Helvetica');
    const fy = doc.y + 40;
    doc.text('___________________________', 80, fy, { width: 200, align: 'center' });
    doc.text('VeltrixIntegra', 80, fy + 15, { width: 200, align: 'center' });
    doc.text('Claudio Urbina Vargas', 80, fy + 28, { width: 200, align: 'center' });
    doc.text('RUT: _______________', 80, fy + 41, { width: 200, align: 'center' });
    doc.text('___________________________', 320, fy, { width: 200, align: 'center' });
    doc.text('El Cliente', 320, fy + 15, { width: 200, align: 'center' });
    doc.text('_______________________', 320, fy + 28, { width: 200, align: 'center' });
    doc.text('RUT: _______________', 320, fy + 41, { width: 200, align: 'center' });

    // Pie de página
    const pages = doc.bufferedPageCount;
    for (let i = 0; i < pages; i++) {
      doc.switchToPage(i);
      doc.fillColor(BLUE.muted).fontSize(7).font('Helvetica-Oblique')
        .text(`VeltrixIntegra  |  Las Acacias 450, Villa Alemana  |  veltrixintegra@gmail.com  |  pág. ${i + 1}/${pages}`, 55, doc.page.height - 30, { align: 'center', width: W - 110 });
    }

    doc.end();
  });
}
