import {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType,
  Table, TableRow, TableCell, WidthType, ShadingType,
  PageOrientation, convertInchesToTwip,
} from 'docx';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const BLUE = {
  primary: '4A90D9', dark: '2B5797', medium: '5B9BD5', light: 'D6E4F0',
  lighter: 'EAF2FB', accent: '7BAFD4', text: '333333', muted: '8A9BB0', white: 'FFFFFF',
};

const c = (hex: string) => hex.replace('#', '');

function h(text: string) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 300, after: 140 },
    children: [new TextRun({ text, bold: true, color: c(BLUE.dark), size: 28 })],
  });
}

function p(text: string) {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { after: 120, line: 340 },
    children: [new TextRun({ text, size: 24, color: c(BLUE.text) })],
  });
}

function bullet(text: string) {
  return new Paragraph({
    spacing: { after: 80, line: 320 },
    bullet: { level: 0 },
    children: [new TextRun({ text, size: 24, color: c(BLUE.text) })],
  });
}

function paso(num: number, texto: string) {
  return new Paragraph({
    spacing: { after: 100, line: 320 },
    children: [
      new TextRun({ text: `Paso ${num}. `, bold: true, size: 24, color: c(BLUE.dark) }),
      new TextRun({ text: texto, size: 24, color: c(BLUE.text) }),
    ],
  });
}

export async function GET() {
  const doc = new Document({
    creator: 'VeltrixIntegra',
    title: 'Manual de Uso — CEOP Regional',
    description: 'Manual sencillo para usuarios no técnicos',
    styles: { default: { document: { run: { font: 'Calibri', size: 24 } } } },
    sections: [{
      properties: {
        page: { margin: convertInchesToTwip(0.9), size: { orientation: PageOrientation.PORTRAIT } },
      },
      children: [
        new Paragraph({ spacing: { before: 2800 } }),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: '2026', size: 18, color: c(BLUE.muted) })] }),
        new Paragraph({ spacing: { before: 500 } }),
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 100 }, children: [new TextRun({ text: 'Manual de Uso', size: 48, bold: true, color: c(BLUE.primary) })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 }, children: [new TextRun({ text: 'CEOP Regional', size: 44, bold: true, color: c(BLUE.dark) })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 400 }, children: [new TextRun({ text: 'Una guía sencilla para usar la página de emergencias', size: 22, color: c(BLUE.muted), italics: true })] }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [new TableRow({
            children: [new TableCell({
              shading: { type: ShadingType.SOLID, color: c(BLUE.primary), fill: c(BLUE.primary) },
              children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'VeltrixIntegra  |  Las Acacias 450 poniente paradero 12, Villa Alemana', size: 18, color: 'FFFFFF', bold: true })] })],
            })],
          })],
        }),
        new Paragraph({ spacing: { before: 60 } }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [new TableRow({
            children: [new TableCell({
              shading: { type: ShadingType.SOLID, color: c(BLUE.medium), fill: c(BLUE.medium) },
              children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Autor: Claudio Urbina Vargas', size: 18, color: 'FFFFFF', bold: true })] })],
            })],
          })],
        }),
        new Paragraph({ spacing: { before: 600 } }),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Ecosistema Digital 360', size: 20, italics: true, color: c(BLUE.dark) })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'veltrixintegra@gmail.com', size: 18, color: c(BLUE.muted) })] }),

        new Paragraph({ pageBreakBefore: true }),
        h('1. ¿Qué es esta página?'),
        p('Esta página es como una pantalla de televisión que muestra, todo el tiempo, las emergencias que van pasando en la Región de Valparaíso. Imagínese que tiene a seis personas distintas llamándole al mismo tiempo para contarle cosas: una del SENAPRED, otra de Bomberos, otra de Carabineros, otra del SHOA, otra de la Guardiamarina y otra de las radios de la comunidad. En vez de atender seis llamados a la vez, esta página los junta a todos en una sola pantalla y los ordena por hora y por importancia.'),
        p('Usted abre la página y al instante ve qué está pasando, dónde pasó y qué tan grave es. No tiene que llamar a nadie ni esperar a que le cuenten. Todo llega solo.'),
        p('Lo mejor es que la página sabe distinguir lo verdadero de lo falso. Si alguien llama por radio diciendo que hay una emergencia enorme, pero ningún cuerpo oficial lo confirma, la página lo marca como "sin verificar" y si pasa el tiempo sin que se confirme, lo borra solo.'),

        h('2. ¿Qué cosas puedo hacer en esta página?'),
        p('Estas son las acciones principales que usted puede hacer:'),
        bullet('Ver las alertas que van llegando, en el momento en que llegan.'),
        bullet('Ver un mapa con puntos de color que indican dónde pasó cada cosa.'),
        bullet('Saber cuáles alertas son de verdad y cuáles son falsas o ya pasaron.'),
        bullet('Recibir avisos en la campanita cuando llegan noticias nuevas.'),
        bullet('Llenar fichas para dejar registro de las emergencias.'),
        bullet('Bajar toda la información en archivos Excel, Word, PowerPoint o PDF.'),
        bullet('Revisar que el sistema cumpla con las leyes de emergencias de Chile.'),
        bullet('Borrar las alertas viejas o falsas para que la pantalla quede limpia.'),

        h('3. Cómo movernos por la página'),
        p('La página tiene cinco secciones. Para cambiar de una a otra, haga clic en el menú que está al lado izquierdo:'),
        bullet('Panel principal — es la pantalla de inicio, con las cifras y los gráficos.'),
        bullet('Mapa — muestra el mapa con los puntos de cada emergencia.'),
        bullet('Alertas en vivo — una lista con todas las alertas que van llegando.'),
        bullet('Fichas de Registro de Operativo — el formulario para registrar emergencias.'),
        bullet('Cumplimiento legal — la lista de leyes que respeta el sistema.'),

        h('4. Cómo ver las alertas que van llegando'),
        p('Las alertas aparecen solas. No tiene que hacer nada para que lleguen — el sistema las recibe automáticamente de las seis fuentes y las muestra en la pantalla.'),
        p('Cada alerta se ve como una tarjeta con un ícono de color según el tipo de evento, el título de lo que pasó, el nombre de quién lo reportó, un color según la gravedad y un sello que dice "Verificada", "Sin verificar" o "Falsa".'),

        h('5. Cómo usar el mapa'),
        p('Haga clic en "Mapa georreferencial" en el menú izquierdo. Se abre un mapa de la Región de Valparaíso con puntos de colores.'),
        p('Cada color significa algo distinto:'),
        bullet('Rojo: incendio.'),
        bullet('Celeste: marea o marejada.'),
        bullet('Morado: sismo.'),
        bullet('Café: aluvión o derrumbe.'),
        bullet('Verde: aviso meteorológico (viento, lluvia).'),
        p('Los puntos que titilan con un halo rojo son las emergencias más graves. Si hace clic en un punto, se abre un cuadrito con el detalle.'),

        h('6. Cómo saber cuáles alertas son de verdad'),
        p('Cada alerta trae un sello que puede ser de tres tipos:'),
        bullet('Verificada (verde con un cheque): viene de una fuente oficial y se confirma que es real.'),
        bullet('Sin verificar (amarillo con un signo de exclamación): es un reporte que todavía no se ha confirmado.'),
        bullet('Falsa (rojo con una equis): se revisó y no se pudo confirmar. No es real o ya pasó.'),
        p('Además, las alertas viejas se borran solas. Las de Bomberos y Carabineros duran 4 horas. Las de SENAPRED y SHOA duran 12 horas.'),

        h('7. La campanita de avisos'),
        p('Arriba a la derecha hay una campanita. Cuando llegan alertas nuevas, la campanita muestra un numerito ámbar con la cantidad de avisos sin leer.'),
        p('Haga clic en la campanita para ver los últimos avisos. Los avisos no saltan en la pantalla como carteles molestosos. Todo se junta adentro de la campanita.'),
        p('Si deja la página abierta pero minimizada y llega una emergencia grave, el computador le va a mandar una notificación nativa.'),

        h('8. Las fichas de registro de operativo — para dejar registro'),
        p('Cuando hay una emergencia, la ley exige dejar un registro escrito. Para llenarla:'),
        paso(1, 'Haga clic en "Fichas de Registro de Operativo" en el menú izquierdo.'),
        paso(2, 'En el formulario de la izquierda, escoja el nivel: Cardinal, Intermedia o Base.'),
        paso(3, 'Escriba la dirección y el sector donde pasó.'),
        paso(4, 'Ponga los números: cuántos damnificados, evacuados, heridos, fallecidos, viviendas afectadas.'),
        paso(5, 'Marque en el checklist qué instituciones participaron.'),
        paso(6, 'Escoja los recursos que se enviaron.'),
        paso(7, 'Escriba el nombre de quien fiscaliza y cualquier nota útil.'),
        paso(8, 'Haga clic en el botón "Registrar ficha de registro de operativo".'),

        h('9. Cómo bajar la información en archivos'),
        p('Arriba, en la barra superior, hay un botón verde-ámbar que dice "Exportar". Haga clic ahí y se abren cinco opciones:'),
        bullet('Excel: un archivo con los datos en tablas, para filtrar y ordenar.'),
        bullet('Word: un informe escrito con la información del día.'),
        bullet('PowerPoint: una presentación con láminas para mostrar en una reunión.'),
        bullet('PDF: lo mismo que el Word pero en formato para imprimir.'),
        bullet('Guía instructiva: un manual más detallado del sistema.'),

        h('10. Lo que ve en el Panel principal'),
        p('Cuando entra a la página, lo primero que ve son cuatro tarjetas con números grandes: total de alertas registradas, activas en las últimas 24 horas, de alta severidad y fichas de registro de operativo registradas.'),
        p('Debajo hay un cuadro grande que dice "Incidentes Activos Reales de N registrados". Ese número es el más importante.'),

        h('11. Resumen de botones útiles'),
        p('Estos son los botones que más va a usar:'),
        bullet('Campanita (arriba derecha): ver los últimos avisos.'),
        bullet('Exportar (arriba derecha): bajar archivos Excel, Word, PowerPoint o PDF.'),
        bullet('Sol/Luna (arriba derecha): cambiar entre modo claro y oscuro.'),
        bullet('Centrar última alerta (en el mapa): acercar el mapa al evento más reciente.'),
        bullet('Mostrar falsas (en el mapa): prender o apagar las alertas falsas del mapa.'),
        bullet('Verificar con fuentes reales (en el mapa): revisar si las alertas calzan con lo que publican las instituciones.'),
        bullet('Eliminar alertas no reales (en el mapa): borrar las falsas y las viejas.'),
        bullet('Purgar no vigentes (en la consola de filtraje): limpiar todo lo que ya no es de hoy.'),
        bullet('Simular (en el panel de fuentes): forzar que una fuente emita una alerta de prueba.'),
        bullet('Registrar ficha de registro de operativo (en la sección FIB): guardar el registro de una emergencia.'),

        h('12. En pocas palabras'),
        p('La página hace tres cosas: junta las alertas de seis instituciones en una sola pantalla; le dice cuáles son de verdad y cuáles no; y le deja bajar todo en archivos para informar. Si tiene una duda sobre algún botón, vuelva a esta guía y busque la sección que corresponda.'),

        new Paragraph({ spacing: { before: 400 } }),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'VeltrixIntegra  |  Las Acacias 450 poniente paradero 12, Villa Alemana  |  veltrixintegra@gmail.com', size: 16, italics: true, color: c(BLUE.muted) })] }),
        new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Ecosistema Digital 360  ·  2026', size: 14, color: c(BLUE.muted) })] }),
      ],
    }],
  });

  const buffer = await Packer.toBuffer(doc);
  const filename = 'Manual-de-Uso-CEOP-Regional_VeltrixIntegra.docx';
  return new Response(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  });
}