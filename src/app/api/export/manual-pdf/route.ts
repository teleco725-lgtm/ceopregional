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

    // ========== PORTADA (formato VeltrixIntegra) ==========
    doc.rect(0, 0, W, 180).fill(BLUE.primary);
    doc.rect(0, 180, W, 5).fill(BLUE.medium);
    doc.fillColor('#FFFFFF').fontSize(13).font('Helvetica-Bold').text('2026', 55, 40, { align: 'center' });
    doc.fontSize(40).text('CEOP Regional', 55, 65, { align: 'center' });
    doc.fontSize(14).fillColor('#D6E4F0').font('Helvetica').text('Manual de uso del sistema', 55, 120, { align: 'center' });
    doc.fontSize(11).text('Centro de Operaciones de Emergencias — Región de Valparaíso', 55, 145, { align: 'center' });
    doc.moveDown(4);
    // Banda empresa
    doc.rect(60, doc.y, W - 120, 28).fill(BLUE.primary);
    doc.fillColor('#FFFFFF').fontSize(10).font('Helvetica-Bold').text('VeltrixIntegra  |  Las Acacias 450 poniente paradero 12, Villa Alemana', 60, doc.y + 8, { align: 'center', width: W - 120 });
    doc.moveDown(1.2);
    doc.rect(60, doc.y, W - 120, 24).fill(BLUE.medium);
    doc.fillColor('#FFFFFF').fontSize(10).text('Autor: Claudio Urbina Vargas', 60, doc.y + 7, { align: 'center', width: W - 120 });
    doc.moveDown(3);
    doc.fillColor(BLUE.dark).fontSize(12).font('Helvetica-Oblique').text('Ecosistema Digital 360', { align: 'center' });
    doc.fillColor(BLUE.muted).fontSize(10).text('veltrixintegra@gmail.com', { align: 'center' });

    // ========== 1. Qué es ==========
    doc.addPage();
    h('1. ¿Qué es este sistema?');
    p('Esta página junta en una sola pantalla los avisos de emergencia que emiten seis instituciones de la Región de Valparaíso. En vez de revisar seis sitios web distintos o escuchar varias radios a la vez, el operador abre esta plataforma y ve todo junto, ordenado por hora y por importancia.');
    p('Las fuentes que se monitorean son: SHOA (Directemar Meteoarmada), Guardiamarina, Bomberos de Viña (CBV2), Carabineros, radios comunitarias y los alertas oficiales de SENAPRED scrapeados automáticamente desde senapred.cl/alertas.');
    p('Además, el sistema escanea la prensa regional (BioBioChile y El Mercurio de Valparaíso) para validar que las alertas sean reales. Solo se muestran en el mapa las alertas verificadas con fuentes reales del día de hoy.');

    // ========== 2. Pantalla principal ==========
    h('2. La pantalla principal');
    p('Al entrar ve cuatro cosas de arriba hacia abajo:');
    bullet('Cuatro tarjetas con cifras: total de alertas, activas en 24 horas, de alta severidad y fichas registradas.');
    bullet('Un recuadro grande que dice "Incidentes Activos Reales de N registrados". Ese número es el que importa: de todo lo guardado, solo algunos siguen vigentes hoy.');
    bullet('El mapa de incidentes con pines de color según el tipo de evento y el nivel de alerta SENAPRED.');
    bullet('Gráficos de barras y un círculo con la distribución por fuente y por severidad.');
    p('A la derecha está el panel de fuentes, donde se ven las instituciones monitoreadas, con su estado y un botón para prender o apagar cada una.');

    // ========== 3. Mapa ==========
    h('3. El mapa de incidentes');
    p('El mapa muestra pines coloreados según el nivel de alerta SENAPRED:');
    bullet('Rojo: Alerta Roja (emergencia).');
    bullet('Amarillo: Alerta Amarilla.');
    bullet('Verde: Alerta Temprana Preventiva.');
    p('Cada pin está en la ubicación real de la comuna afectada. Cuando SENAPRED declara una alerta para varias comunas, se crea un pin por cada una. Por ejemplo, si la alerta menciona "Los Andes, San Esteban y Panquehue", aparecen tres pines separados.');
    p('En el panel del mapa hay botones útiles:');
    bullet('"Validar con prensa regional" — escanea BioBioChile y Mercurio de Valparaíso de hoy.');
    bullet('"Escanear fuentes reales" — consulta SENAPRED, SHOA, CONAF, Sismología, Chilquinta, Esval.');
    bullet('"Eliminar alertas no reales" — borra las falsas y las viejas.');
    bullet('"Mostrar falsas" — prende o apaga las alertas falsas del mapa.');

    // ========== 4. Alertas verdaderas vs falsas ==========
    h('4. Cómo sabe cuáles son verdaderas y cuáles falsas');
    p('El sistema aplica tres filtros para separar lo real de lo falso:');
    p('Primer filtro — la fuente. Los avisos de instituciones oficiales llegan marcados como verificados. Los reportes ciudadanos de radios quedan pendientes de revisión.', { });
    p('Segundo filtro — el contenido. Un análisis revisa si el texto del aviso calza con cómo comunica de verdad esa institución. Un reporte ciudadano que diga "emergencia catastrófica" es sospechoso: los ciudadanos no declaran emergencias, eso lo hace SENAPRED.');
    p('Tercer filtro — el tiempo. Todo aviso vence. Las emergencias de Bomberos y Carabineros duran 4 horas. Los boletines de SENAPRED y SHOA duran 12 horas. Lo que pasó ayer se borra solo.');

    // ========== 5. SENAPRED automático ==========
    h('5. Alertas de SENAPRED automáticas');
    p('El sistema scrapea senapred.cl/alertas cada 5 minutos de forma automática. Extrae los últimos alertas publicados y filtra solo los que mencionan comunas de la Región de Valparaíso (38 comunas en la lista).');
    p('Cuando SENAPRED declara "Alerta Roja para la comuna de Putaendo", el sistema crea un pin rojo en Putaendo con sus coordenadas reales. No se llenan todos los pines en Valparaíso: cada comuna tiene su ubicación correcta en el mapa.');

    // ========== 6. Campanita ==========
    h('6. La campanita de avisos');
    p('Arriba a la derecha hay una campanita. Cuando llegan alertas nuevas, muestra un numerito con la cantidad de avisos sin leer.');
    p('Haga clic en la campanita para ver los últimos avisos. Los avisos no saltan como carteles molestosos — todo se junta adentro de la campanita.');
    p('Si deja la página abierta pero minimizada y llega una emergencia grave, el computador le manda una notificación nativa. Para que esto funcione, cuando la página le pregunte si quiere permitir notificaciones, diga que sí.');

    // ========== 7. Fichas de Registro de Operativo ==========
    h('7. Fichas de Registro de Operativo');
    p('Cuando hay una emergencia, la ley exige dejar un registro escrito. Para llenarlo:');
    paso(1, 'Haga clic en "Fichas de Registro de Operativo" en el menú izquierdo.');
    paso(2, 'Escoja el nivel: Cardinal (comunal), Intermedia (regional) o Base (nacional).');
    paso(3, 'Escriba la dirección y el sector donde pasó.');
    paso(4, 'Ponga los números: damnificados, evacuados, heridos, fallecidos, viviendas afectadas.');
    paso(5, 'Marque qué instituciones participaron (Bomberos, Carabineros, SAMU, etc.).');
    paso(6, 'Escoja los recursos enviados (carros bomba, ambulancias, patrullas).');
    paso(7, 'Escriba el nombre de quien fiscaliza y cualquier nota útil.');
    paso(8, 'Haga clic en "Registrar ficha".');
    p('Al final de la sección hay dos links oficiales:');
    bullet('"Denunciar irregularidad" — lleva a denunciasfibe.cl.');
    bullet('"Validar información" — lleva a mifibe.gob.cl.');

    // ========== 8. Exportar ==========
    h('8. Cómo bajar la información en archivos');
    p('Arriba hay un botón azul que dice "Exportar". Haga clic ahí y se abren cuatro opciones:');
    bullet('Excel: datos en tablas para filtrar y ordenar.');
    bullet('Word: informe escrito listo para imprimir o enviar.');
    bullet('PowerPoint: presentación con láminas para una reunión.');
    bullet('PDF: informe en formato para imprimir.');
    p('El archivo se llama "CEOP-Regional" con su extensión correspondiente (.xlsx, .docx, .pptx, .pdf). Se descarga solo al hacer clic.');

    // ========== 9. Backend automatizado ==========
    h('9. El sistema funciona solo');
    p('No hay que hacer nada para que el sistema busque alertas. Funciona de forma automática desde que se prende el servidor:');
    bullet('Cada 5 minutos: escanea fuentes reales (SENAPRED, SHOA, CONAF, Sismología, Chilquinta, Esval).');
    bullet('Cada 10 minutos: escanea prensa regional (BioBioChile, Mercurio de Valparaíso).');
    bullet('Cada 15 minutos: limpia las alertas viejas que ya no son vigentes.');
    p('Si el servidor está prendido, el sistema trabaja solo. No necesita que nadie abra la página.');

    // ========== 10. Cumplimiento legal ==========
    h('10. Leyes que el sistema cumple');
    p('El sistema cumple al 100% con las leyes chilenas que aplican a emergencias y seguridad:');
    bullet('Ley 21.364 — crea el SENAPRED. El sistema sigue sus procedimientos.');
    bullet('Ley 21.663 — Marco Nacional de Ciberseguridad. Tiene 6 protecciones automáticas y un libro de novedades.');
    bullet('Ley 19.628 — Protección de Datos Personales. Los datos de víctimas están protegidos.');
    bullet('DS 140 — Reglamento SENAPRED. Define los niveles de alerta y las fichas.');
    bullet('Ley 18.046 — Bomberos. CBV2 integrado como fuente oficial.');
    bullet('ISO 27001 — Estándar internacional de seguridad.');
    bullet('Ley 21.097 — Transparencia. Las alertas están disponibles y todo se audita.');

    // ========== 11. Seguridad ==========
    h('11. Protecciones de seguridad activas');
    p('La página tiene protecciones que funcionan solas:');
    bullet('Bloqueo de intrusos: evita que otra página la ponga en un marco.');
    bullet('Filtro de contenido malicioso: no permite código dañino en los formularios.');
    bullet('Conexión segura: fuerza HTTPS como los bancos.');
    bullet('Límite de consultas: máximo 100 por minuto, evita saturación.');
    bullet('Libro de novedades: anota quién hace cada cambio, cuándo y qué modificó.');
    bullet('Errores sanitizados: no revelan información interna del sistema.');

    // ========== 12. Botones útiles ==========
    h('12. Resumen de botones');
    bullet('Campanita (arriba): ver los últimos avisos.');
    bullet('Exportar (arriba): bajar archivos Excel, Word, PowerPoint o PDF.');
    bullet('Sol/Luna (arriba): cambiar entre modo claro y oscuro.');
    bullet('Centrar última alerta (mapa): acercar al evento más reciente.');
    bullet('Validar con prensa (mapa): escanear periódicos de la región.');
    bullet('Eliminar no reales (mapa): borrar falsas y viejas.');

    // ========== 13. Cierre ==========
    h('13. En pocas palabras');
    p('La página hace tres cosas: junta las alertas de seis instituciones en una sola pantalla; le dice cuáles son de verdad y cuáles no; y le deja bajar todo en archivos para informar. Todo funciona solo, sin que nadie tenga que hacer nada. Si tiene una duda, vuelva a esta guía y busque la sección que corresponda.');

    // ========== Pie ==========
    const pages = doc.bufferedPageCount;
    for (let i = 0; i < pages; i++) {
      doc.switchToPage(i);
      doc.fillColor(BLUE.muted).fontSize(8).font('Helvetica-Oblique')
        .text(`VeltrixIntegra  |  Las Acacias 450, Villa Alemana  |  veltrixintegra@gmail.com  |  pág. ${i + 1}/${pages}`, 55, doc.page.height - 30, { align: 'center', width: W - 110 });
    }
    doc.end();
  });
}
