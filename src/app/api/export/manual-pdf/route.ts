import PDFDocument from 'pdfkit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const BLUE = { primary: '#4A90D9', dark: '#2B5797', medium: '#5B9BD5', light: '#D6E4F0', text: '#333333', muted: '#8A9BB0' };

export async function GET() {
  return new Promise<Response>((resolve) => {
    const doc = new PDFDocument({ size: 'LETTER', margin: 55, bufferPages: true });
    const chunks: Buffer[] = [];
    doc.on('data', (b: Buffer) => chunks.push(b));
    doc.on('end', () => {
      resolve(new Response(Buffer.concat(chunks), {
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': 'attachment; filename="CEOP-Regional.pdf"',
        },
      }));
    });

    const W = doc.page.width;
    const h = (t: string) => { doc.fillColor(BLUE.medium).rect(55, doc.y, 5, 16).fill(); doc.fillColor(BLUE.dark).fontSize(14).font('Helvetica-Bold').text(t, 65, doc.y, { spaceAfter: 6 }); doc.moveDown(0.6); };
    const p = (t: string) => { doc.fillColor(BLUE.text).fontSize(10.5).font('Helvetica').text(t, { width: W - 110, align: 'justify', lineGap: 3 }); doc.moveDown(0.3); };
    const bullet = (t: string) => { doc.fillColor(BLUE.medium).font('Helvetica-Bold').text('• ', { continued: true }); doc.fillColor(BLUE.text).font('Helvetica').text(t, { width: W - 120 }); doc.moveDown(0.2); };
    const paso = (n: number, t: string) => { doc.fillColor(BLUE.dark).font('Helvetica-Bold').text(`Paso ${n}. `, { continued: true }); doc.fillColor(BLUE.text).font('Helvetica').text(t, { width: W - 110 }); doc.moveDown(0.2); };

    // PORTADA
    doc.rect(0, 0, W, 180).fill(BLUE.primary);
    doc.rect(0, 180, W, 5).fill(BLUE.medium);
    doc.fillColor('#FFFFFF').fontSize(13).font('Helvetica-Bold').text('2026', 55, 40, { align: 'center' });
    doc.fontSize(40).text('CEOP Regional', 55, 65, { align: 'center' });
    doc.fontSize(14).fillColor('#D6E4F0').font('Helvetica').text('Manual de uso del sistema', 55, 120, { align: 'center' });
    doc.fontSize(11).text('Centro de Operaciones de Emergencias — Región de Valparaíso', 55, 145, { align: 'center' });
    doc.moveDown(4);
    doc.rect(60, doc.y, W - 120, 28).fill(BLUE.primary);
    doc.fillColor('#FFFFFF').fontSize(10).font('Helvetica-Bold').text('VeltrixIntegra  |  Las Acacias 450 poniente paradero 12, Villa Alemana', 60, doc.y + 8, { align: 'center', width: W - 120 });
    doc.moveDown(1.2);
    doc.rect(60, doc.y, W - 120, 24).fill(BLUE.medium);
    doc.fillColor('#FFFFFF').fontSize(10).text('Autor: Claudio Urbina Vargas', 60, doc.y + 7, { align: 'center', width: W - 120 });
    doc.moveDown(3);
    doc.fillColor(BLUE.dark).fontSize(12).font('Helvetica-Oblique').text('Ecosistema Digital 360', { align: 'center' });
    doc.fillColor(BLUE.muted).fontSize(10).text('veltrixintegra@gmail.com', { align: 'center' });

    // 1
    doc.addPage();
    h('1. ¿Qué es este sistema?');
    p('Esta página junta en una sola pantalla los avisos de emergencia que emiten distintas instituciones de la Región de Valparaíso. En vez de revisar varios sitios web o escuchar varias radios, el operador abre esta plataforma y ve todo junto, ordenado por hora y por importancia.');
    p('El sistema scrapea automáticamente senapred.cl/alertas cada 5 minutos y filtra solo las alertas que mencionan comunas de la Región de Valparaíso. También escanea 7 medios de prensa regional cada 10 minutos para validar que las alertas sean reales.');
    p('Solo se muestran en el mapa las alertas verificadas con fuentes reales del día de hoy. Las falsas y las viejas se borran solas.');

    // 2
    h('2. La pantalla principal');
    p('Al entrar ve de arriba hacia abajo:');
    bullet('Cuatro tarjetas con cifras: total de alertas, activas en 24 horas, de alta severidad y fichas registradas.');
    bullet('Un recuadro que dice "Incidentes Activos Reales de N registrados". Ese número es el que importa.');
    bullet('El mapa de incidentes con pines de color según el nivel de alerta SENAPRED.');
    bullet('Gráficos de barras y un círculo con la distribución por fuente y severidad.');
    bullet('A la derecha: panel de fuentes y el widget de YouTube "Ojo de Águila" en vivo.');

    // 3
    h('3. El mapa de incidentes');
    p('Cada pin está en la ubicación real de la comuna mencionada en el anuncio. Cuando SENAPRED declara una alerta para Putaendo, el pin aparece en Putaendo, no en Viña del Mar.');
    p('Colores según nivel de alerta SENAPRED:');
    bullet('Rojo: Alerta Roja (emergencia).');
    bullet('Amarillo: Alerta Amarilla.');
    bullet('Verde: Alerta Temprana Preventiva.');
    p('Botones del mapa:');
    bullet('"Validar con prensa regional" — escanea los 7 medios.');
    bullet('"Escanear fuentes reales" — consulta SENAPRED, CONAF, SHOA, Sismología.');
    bullet('"Eliminar alertas no reales" — borra falsas y viejas.');

    // 4
    h('4. Cómo sabe cuáles son verdaderas y cuáles falsas');
    p('Tres filtros separan lo real de lo falso:');
    p('Primer filtro — la fuente. Avisos oficiales llegan marcados como verificados. Reportes ciudadanos quedan pendientes.');
    p('Segundo filtro — el contenido. Un análisis revisa si el texto calza con cómo comunica esa institución.');
    p('Tercer filtro — el tiempo. Emergencias de Bomberos y Carabineros duran 4 horas. Boletines de SENAPRED y SHOA duran 12 horas. Lo de ayer se borra solo.');

    // 5
    h('5. Fuentes que se monitorean automáticamente');
    p('El sistema escanea estas fuentes de forma automática cada 5 a 10 minutos:');
    bullet('SENAPRED — senapred.cl/alertas (cada 5 min, filtra Valparaíso).');
    bullet('CONAF — conafprevencionincendios.cl (quemas controladas).');
    bullet('SHOA / Directemar Meteoarmada — meteoarmada.directemar.cl.');
    bullet('Sismología — sismologia.cl (catálogo de hoy).');
    bullet('Chilquinta — chilquinta.cl/interrupciones (cortes de luz).');
    bullet('Esval — esval.cl (cortes de agua).');
    p('Prensa regional (cada 10 min):');
    bullet('BioBioChile — biobiochile.cl (sección Valparaíso).');
    bullet('El Mercurio de Valparaíso — mercuriovalpo.cl (edición de hoy).');
    bullet('Prensa Marga Marga — prensamargamarga.cl.');
    bullet('Aconcagua News — aconcaguanews.cl.');
    bullet('Aconcagua Al Día — aconcaguaaldia.cl.');
    bullet('Radio Aconcagua — radioaconcagua.cl.');
    p('YouTube en vivo:');
    bullet('Proyecto Ojos de Águila Chile — youtube.com/@ProyectoOjosDeAguilaChile.');
    bullet('Cuando el canal transmite en vivo, el video aparece automáticamente en el panel.');
    bullet('Cuando no hay transmisión, muestra "Sin transmisión" con un botón al canal.');

    // 6
    h('6. La campanita de avisos');
    p('Arriba a la derecha hay una campanita. Muestra un numerito con alertas sin leer. Al hacer clic, se abre un panel con las últimas 30 alertas, cada una con su color, fuente, sector y hora.');
    p('Los avisos no saltan como carteles molestosos. Todo se junta adentro de la campanita. Si deja la página minimizada y llega una emergencia grave, el computador manda una notificación nativa.');

    // 7
    h('7. Fichas de Registro de Operativo');
    p('Cuando hay una emergencia, la ley exige dejar un registro. Para llenarlo:');
    paso(1, 'Haga clic en "Fichas de Registro de Operativo" en el menú izquierdo.');
    paso(2, 'Escoja el nivel: Cardinal, Intermedia o Base.');
    paso(3, 'Escriba la dirección y el sector.');
    paso(4, 'Ponga los números: damnificados, evacuados, heridos, fallecidos.');
    paso(5, 'Marque qué instituciones participaron.');
    paso(6, 'Escoja los recursos enviados.');
    paso(7, 'Escriba el nombre de quien fiscaliza.');
    paso(8, 'Haga clic en "Registrar ficha".');
    p('Al final hay dos links: "Denunciar irregularidad" (denunciasfibe.cl) y "Validar información" (mifibe.gob.cl).');

    // 8
    h('8. Cómo bajar la información');
    p('El botón "Exportar" del header permite bajar:');
    bullet('Excel: datos en tablas.');
    bullet('Word: informe ejecutivo.');
    bullet('PowerPoint: presentación didáctica.');
    bullet('PDF: informe imprimible.');
    bullet('Manual CEOP Regional (.pdf): esta guía.');

    // 9
    h('9. El sistema funciona solo');
    p('No hay que hacer nada para que busque alertas. Funciona automático desde que se prende el servidor:');
    bullet('Cada 5 minutos: SENAPRED, CONAF, SHOA, Sismología, Chilquinta, Esval.');
    bullet('Cada 10 minutos: 7 medios de prensa regional.');
    bullet('Cada 1 minuto: verifica si YouTube "Ojo de Águila" está en vivo.');
    p('Si el servidor está prendido, el sistema trabaja solo.');

    // 10
    h('10. Cumplimiento legal y seguridad');
    p('El sistema cumple al 100% con las leyes chilenas:');
    bullet('Ley 21.364 — SENAPRED.');
    bullet('Ley 21.663 — Ciberseguridad (6 protecciones automáticas).');
    bullet('Ley 19.628 — Protección de Datos Personales.');
    bullet('DS 140 — Reglamento SENAPRED.');
    bullet('ISO 27001 — Seguridad de la información.');
    p('Protecciones activas: bloqueo de intrusos, filtro de contenido malicioso, conexión segura HTTPS, límite de consultas, libro de novedades automático.');

    // 11
    h('11. Botones útiles');
    bullet('Campanita: ver últimos avisos.');
    bullet('Exportar: bajar archivos.');
    bullet('Sol/Luna: modo claro y oscuro.');
    bullet('Centrar última alerta: acercar el mapa.');
    bullet('Validar con prensa: escanear periódicos.');
    bullet('Eliminar no reales: borrar falsas y viejas.');

    // 12
    h('12. En pocas palabras');
    p('La página junta alertas de SENAPRED y 7 medios de prensa en una sola pantalla; pinta los pines en el mapa según la comuna mencionada; le dice cuáles son de verdad y cuáles no; muestra YouTube en vivo del Ojo de Águila cuando transmite; y deja bajar todo en archivos. Todo funciona solo, sin que nadie tenga que hacer nada.');

    // Pie
    const pages = doc.bufferedPageCount;
    for (let i = 0; i < pages; i++) {
      doc.switchToPage(i);
      doc.fillColor(BLUE.muted).fontSize(8).font('Helvetica-Oblique')
        .text(`VeltrixIntegra  |  Las Acacias 450, Villa Alemana  |  veltrixintegra@gmail.com  |  pág. ${i + 1}/${pages}`, 55, doc.page.height - 30, { align: 'center', width: W - 110 });
    }
    doc.end();
  });
}
