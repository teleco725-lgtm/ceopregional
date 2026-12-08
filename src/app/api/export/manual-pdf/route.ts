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
          'Content-Disposition': 'attachment; filename="CEOP-Regional-Manual-v3.pdf"',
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
    doc.fontSize(14).fillColor('#D6E4F0').font('Helvetica').text('Manual de uso del sistema — Versión 3.0', 55, 120, { align: 'center' });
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
    p('El sistema escanea automáticamente fuentes oficiales cada 10 minutos mediante GitHub Actions: SENAPRED, SHOA, Esval, Chilquinta, Sismología, CONAF y 7 medios de prensa regional. Las alertas se guardan en una base de datos PostgreSQL (Neon) y se muestran en tiempo real.');
    p('Solo se muestran en el mapa las alertas verificadas con fuentes reales del día de hoy. Las falsas y las viejas se borran solas mediante filtrado temporal (TTL de 4 horas para operacionales, 12 horas para boletines).');

    // 2
    h('2. La pantalla principal y el menú');
    p('El sistema tiene 6 secciones en el menú lateral izquierdo:');
    bullet('Panel principal — cifras, mapa, gráficos, feed de alertas y widget de Ojo de Águila.');
    bullet('Mapa georreferencial — mapa interactivo con pines por tipo de evento.');
    bullet('Alertas en vivo — lista completa con filtros por fuente, tipo y severidad.');
    bullet('Fichas de Registro de Operativo — formulario obligatorio (DS 140).');
    bullet('Cumplimiento legal — 11 normas verificadas.');
    bullet('Ojo de Águila — reproductor de YouTube a pantalla completa.');
    p('Arriba a la derecha: buscador, botón de tema (sol/luna), botón Exportar y campanita de notificaciones.');

    // 3
    h('3. Sección "Ojo de Águila" — video siempre reproduciéndose');
    p('Esta sección reproduce el canal de YouTube "Proyecto Ojos de Águila Chile" de forma permanente. Nunca queda vacía:');
    bullet('Si el canal está transmitiendo en vivo: reproduce la transmisión automáticamente (muteada). Una etiqueta roja "EN VIVO" parpadea encima del video.');
    bullet('Si no está en vivo: reproduce los últimos videos del canal en bucle (playlist automática de subidas).');
    bullet('El sonido viene silenciado al iniciar (los navegadores bloquean autoplay con sonido). Haga clic en el botón de altavoz para activarlo.');
    bullet('Cuando el canal pasa de "no en vivo" a "en vivo", el sistema cambia automáticamente al live y muestra un aviso.');
    bullet('El sistema verifica cada 60 segundos si hay una transmisión activa, usando RSS de YouTube y la API de YouTube Data v3.');
    p('En el panel principal hay una versión compacta del mismo reproductor, con un botón "Pantalla completa" que abre la sección completa.');

    // 4
    h('4. El mapa de incidentes');
    p('Cada pin está en la ubicación real de la comuna mencionada en el anuncio. Cuando SENAPRED declara una alerta para Putaendo, el pin aparece en Putaendo.');
    p('Colores según tipo de evento:');
    bullet('Rojo: incendio. Celeste: marea. Morado: sismo. Café: aluvión. Verde: meteorológico.');
    bullet('Los pines que parpadean con halo rojo son emergencias de alta gravedad.');
    p('Botones del mapa:');
    bullet('"Validar con prensa regional" — escanea los 7 medios.');
    bullet('"Escanear fuentes reales" — consulta SENAPRED, SHOA, CONAF, Sismología.');
    bullet('"Eliminar alertas no reales" — borra falsas y viejas.');

    // 5
    h('5. Cómo sabe cuáles son verdaderas y cuáles falsas');
    p('Tres filtros separan lo real de lo falso:');
    p('Primer filtro — la fuente. Avisos oficiales llegan marcados como verificados. Reportes ciudadanos quedan pendientes.');
    p('Segundo filtro — el contenido. Un análisis con inteligencia artificial revisa si el texto calza con cómo comunica esa institución.');
    p('Tercer filtro — el tiempo. Emergencias de Bomberos y Carabineros duran 4 horas. Boletines de SENAPRED y SHOA duran 12 horas. Lo de ayer se borra solo.');

    // 6
    h('6. Fuentes que se monitorean automáticamente');
    p('El sistema escanea estas fuentes cada 10 minutos mediante GitHub Actions (no requiere que el servidor esté prendido):');
    bullet('SENAPRED — senapred.cl/alertas (filtra Valparaíso).');
    bullet('SHOA / SNAM — snamchile.cl (boletines de marea).');
    bullet('CONAF — conafprevencionincendios.cl (quemas controladas).');
    bullet('Sismología CSN — sismologia.cl (catálogo de hoy).');
    bullet('Esval — esval.cl (cortes de agua).');
    bullet('Chilquinta — chilquinta.cl (cortes de luz).');
    p('Prensa regional (cada 10 min):');
    bullet('BioBioChile, Mercurio de Valparaíso, Soy Valparaíso, Prensa Marga Marga, Aconcagua News, Aconcagua Al Día, Radio Aconcagua.');
    p('YouTube — Ojo de Águila:');
    bullet('Proyecto Ojos de Águila Chile — @ProyectoOjosDeAguilaChile.');
    bullet('El sentinel verifica cada 60 segundos si hay transmisión en vivo.');
    bullet('Si no hay live, reproduce los últimos videos del canal automáticamente.');

    // 7
    h('7. La campanita de avisos');
    p('Arriba a la derecha hay una campanita. Muestra un numerito con alertas sin leer. Al hacer clic, se abre un panel con las últimas 30 alertas.');
    p('Los avisos no saltan como carteles. Todo se junta adentro de la campanita. Si deja la página minimizada y llega una emergencia grave, el computador manda una notificación nativa.');

    // 8
    h('8. Fichas de Registro de Operativo');
    p('Cuando hay una emergencia, la ley (DS 140) exige dejar un registro. Para llenarlo:');
    paso(1, 'Haga clic en "Fichas de Registro de Operativo" en el menú izquierdo.');
    paso(2, 'Escoja el nivel: Cardinal, Intermedia o Base.');
    paso(3, 'Escriba la dirección y el sector.');
    paso(4, 'Ponga los números: damnificados, evacuados, heridos, fallecidos.');
    paso(5, 'Marque qué instituciones participaron (18 cuerpos disponibles).');
    paso(6, 'Escoja los recursos enviados.');
    paso(7, 'Escriba el nombre de quien fiscaliza.');
    paso(8, 'Haga clic en "Registrar ficha".');
    p('Al final hay dos links: "Denunciar irregularidad" (denunciasfibe.cl) y "Validar información" (mifibe.gob.cl).');

    // 9
    h('9. Cumplimiento legal — 11 normas');
    p('El sistema cumple con 11 normas chilenas e internacionales. Puede verlas todas en la sección "Cumplimiento legal" del menú:');
    bullet('Ley 21.364 — Creación del SENAPRED y SINAPRED.');
    bullet('Decreto Supremo N°140 — Reglamento SENAPRED.');
    bullet('Política Nacional de Seguridad Escolar — Plan PISE.');
    bullet('Ley 19.628 — Protección de datos personales.');
    bullet('Ley 21.663 — Marco Nacional de Ciberseguridad.');
    bullet('Ley 18.046 — Régimen jurídico de Bomberos.');
    bullet('Política SENAPRED — Ficha de Registro de Operativo.');
    bullet('Resolución Exenta SEA — Plan Comunal de Protección Civil.');
    bullet('ISO 27001 — Seguridad de la información.');
    bullet('Ley 21.097 — Transparencia y acceso a la información.');
    bullet('Plan Regional Valparaíso — Plan Regional de Protección Civil.');
    p('Si la base de datos no responde, la sección muestra las 11 normas desde un catálogo estático con estado "Pendiente".');

    // 10
    h('10. Cómo bajar la información');
    p('El botón "Exportar" del header permite bajar:');
    bullet('Excel (.xlsx) — 8 hojas con datos tabulares.');
    bullet('Word (.docx) — informe ejecutivo con narrativa generada por IA.');
    bullet('PowerPoint (.pptx) — presentación de 10 láminas.');
    bullet('PDF — informe imprimible.');
    bullet('Manual CEOP Regional (.pdf) — esta guía.');
    bullet('Guía instructiva (.docx) — instructivo didáctico VeltrixIntegra.');
    bullet('Auditoría de ciberseguridad (.pdf) — informe de cumplimiento rev. 2.0.');

    // 11
    h('11. El sistema funciona solo');
    p('No hay que hacer nada para que busque alertas. Los escaneos los dispara GitHub Actions automáticamente:');
    bullet('Cada 10 minutos: escanea fuentes oficiales + prensa regional.');
    bullet('Cada 60 segundos: verifica si YouTube "Ojo de Águila" está en vivo.');
    bullet('Cada 20 segundos: la página se actualiza con nuevas alertas (polling o SSE).');
    p('El sistema no depende de un servidor local prendido. Funciona desde la nube (Vercel + Neon + GitHub Actions).');

    // 12
    h('12. Auditoría de ciberseguridad — Rev. 2.0');
    p('El sistema cuenta con 13 controles de seguridad verificados (8 originales + 5 nuevos para producción):');
    bullet('Control 9: Autenticación CRON_SECRET en escaneos (401 sin token).');
    bullet('Control 10: SSL obligatorio en Neon (sslmode=require).');
    bullet('Control 11: Secretos en variables de entorno, nunca en código.');
    bullet('Control 12: Validación regex de parámetros en APIs.');
    bullet('Control 13: CSP frame-src YouTube (previene clickjacking).');
    p('Infraestructura: Vercel (serverless, SSL automático, DDoS protection) + Neon PostgreSQL (SSL, pool, backups) + GitHub Actions (secret CRON_SECRET cifrado).');

    // 13
    h('13. Botones útiles');
    bullet('Campanita: ver últimos avisos.');
    bullet('Exportar: bajar archivos (7 formatos).');
    bullet('Sol/Luna: modo claro y oscuro.');
    bullet('Centrar última alerta: acercar el mapa.');
    bullet('Validar con prensa: escanear periódicos.');
    bullet('Eliminar no reales: borrar falsas y viejas.');
    bullet('Ojo de Águila: reproductor de YouTube a pantalla completa.');

    // 14
    h('14. En pocas palabras');
    p('La página junta alertas de SENAPRED, SHOA, CONAF, Esval, Chilquinta, Sismología y 7 medios de prensa en una sola pantalla; pinta los pines en el mapa según la comuna; le dice cuáles son de verdad y cuáles no; reproduce el canal de Ojo de Águila siempre (live o últimos videos); cumple 11 normas legales; y deja bajar todo en archivos. Todo funciona solo desde la nube, sin que nadie tenga que hacer nada.');

    // Pie
    const pages = doc.bufferedPageCount;
    for (let i = 0; i < pages; i++) {
      doc.switchToPage(i);
      doc.fillColor(BLUE.muted).fontSize(8).font('Helvetica-Oblique')
        .text(`VeltrixIntegra  |  CEOP Regional Manual v3.0  |  Diciembre 2026  |  pág. ${i + 1}/${pages}`, 55, doc.page.height - 30, { align: 'center', width: W - 110 });
    }
    doc.end();
  });
}
