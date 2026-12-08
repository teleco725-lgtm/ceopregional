import {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType,
  Table, TableRow, TableCell, WidthType, ShadingType,
  PageOrientation, convertInchesToTwip,
} from 'docx';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// Paleta azul claro suave, no llamativa, profesional y discreta
const BLUE = {
  primary: '4A90D9',    // azul suave (no brillante)
  dark: '2B5797',      // azul oscuro para títulos
  medium: '5B9BD5',    // azul medio para acentos
  light: 'D6E4F0',     // azul muy claro para fondos
  lighter: 'EAF2FB',   // azul casi blanco
  accent: '7BAFD4',    // azul claro apagado
  text: '333333',      // gris oscuro para texto
  muted: '8A9BB0',     // gris azulado para texto secundario
  white: 'FFFFFF',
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

// GET /api/export/manual
// Manual de uso sencillo, sin tecnicismo, para cualquier persona.
export async function GET() {
  const doc = new Document({
    creator: 'VeltrixIntegra',
    title: 'Manual de Uso — COEP Regional',
    description: 'Manual sencillo para usuarios no técnicos',
    styles: { default: { document: { run: { font: 'Calibri', size: 24 } } } },
    sections: [{
      properties: {
        page: { margin: convertInchesToTwip(0.9), size: { orientation: PageOrientation.PORTRAIT } },
      },
      children: [
        new Paragraph({ spacing: { before: 2800 } }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: '2026', size: 18, color: c(BLUE.muted) })],
        }),
        new Paragraph({ spacing: { before: 500 } }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 100 },
          children: [new TextRun({ text: 'Manual de Uso', size: 48, bold: true, color: c(BLUE.primary) })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 200 },
          children: [new TextRun({ text: 'COEP Regional', size: 44, bold: true, color: c(BLUE.dark) })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 400 },
          children: [new TextRun({ text: 'Una guía sencilla para usar la página de emergencias', size: 22, color: c(BLUE.muted), italics: true })],
        }),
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
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: 'Ecosistema Digital 360', size: 20, italics: true, color: c(BLUE.dark) })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: 'veltrixintegra@gmail.com', size: 18, color: c(BLUE.muted) })],
        }),

        new Paragraph({ pageBreakBefore: true }),
        h('1. ¿Qué es esta página?'),
        p('Esta página es como una pantalla de televisión que muestra, todo el tiempo, las emergencias que van pasando en la Región de Valparaíso. Imagínese que tiene a seis personas distintas llamándole al mismo tiempo para contarle cosas: una del SENAPRED, otra de Bomberos, otra de Carabineros, otra del SHOA, otra de la Guardiamarina y otra de las radios de la comunidad. En vez de atender seis llamados a la vez, esta página los junta a todos en una sola pantalla y los ordena por hora y por importancia.'),
        p('Usted abre la página y al instante ve qué está pasando, dónde pasó y qué tan grave es. No tiene que llamar a nadie ni esperar a que le cuenten. Todo llega solo.'),
        p('Lo mejor es que la página sabe distinguir lo verdadero de lo falso. Si alguien llama por radio diciendo que hay una emergencia enorme, pero ningún cuerpo oficial lo confirma, la página lo marca como "sin verificar" y si pasa el tiempo sin que se confirme, lo borra solo. Así la pantalla nunca se llena de cosas que ya pasaron o que no eran ciertas.'),

        h('2. ¿Qué cosas puedo hacer en esta página?'),
        p('Estas son las acciones principales que usted puede hacer:'),
        bullet('Ver las alertas que van llegando, en el momento en que llegan.'),
        bullet('Ver un mapa con puntos de color que indican dónde pasó cada cosa.'),
        bullet('Saber cuáles alertas son de verdad y cuáles son falsas o ya pasaron.'),
        bullet('Recibir avisos en la campanita cuando llegan noticias nuevas.'),
        bullet('Llenar fichas para dejar registro de las emergencias (las fichas de registro de operativo).'),
        bullet('Bajar toda la información en archivos Excel, Word, PowerPoint o PDF.'),
        bullet('Revisar que el sistema cumpla con las leyes de emergencias de Chile.'),
        bullet('Borrar las alertas viejas o falsas para que la pantalla quede limpia.'),

        h('3. Cómo movernos por la página'),
        p('La página tiene cinco secciones. Para cambiar de una a otra, haga clic en el menú que está al lado izquierdo, donde dice:'),
        bullet('Panel principal — es la pantalla de inicio, con las cifras y los gráficos.'),
        bullet('Mapa — muestra el mapa con los puntos de cada emergencia.'),
        bullet('Alertas en vivo — una lista con todas las alertas que van llegando.'),
        bullet('Fichas de Registro de Operativo — el formulario para registrar emergencias.'),
        bullet('Cumplimiento legal — la lista de leyes que respeta el sistema.'),
        p('Arriba, en la barra superior, hay tres cosas útiles: un buscador para encontrar alertas por palabra, una campanita para ver los avisos, y un botón verde-ámbar que dice "Exportar" para bajar archivos.'),

        h('4. Cómo ver las alertas que van llegando'),
        p('Las alertas aparecen solas. No tiene que hacer nada para que lleguen — el sistema las recibe automáticamente de las seis fuentes y las muestra en la pantalla.'),
        p('Cada alerta se ve como una tarjeta con:'),
        bullet('Un ícono de color según el tipo de evento (una llama para incendios, una ola para mareas, etc.).'),
        bullet('El título de lo que pasó.'),
        bullet('El nombre de quién lo reportó (SENAPRED, Bomberos, etc.).'),
        bullet('Un color según la gravedad: celeste para información, amarillo para avisos, naranjo para alertas y rojo para emergencias.'),
        bullet('Un sello que dice "Verificada", "Sin verificar" o "Falsa".'),
        bullet('El sector y la comuna donde pasó, y hace cuánto tiempo llegó.'),
        p('Para ver todas las alertas en una lista, haga clic en "Alertas en vivo" en el menú izquierdo. Ahí puede filtrar por fuente, por tipo, por gravedad y por si son verificadas o falsas.'),

        h('5. Cómo usar el mapa'),
        p('Haga clic en "Mapa georreferencial" en el menú izquierdo. Se abre un mapa de la Región de Valparaíso con puntos de colores.'),
        p('Cada color significa algo distinto:'),
        bullet('Rojo: incendio.'),
        bullet('Celeste: marea o marejada.'),
        bullet('Morado: sismo.'),
        bullet('Café: aluvión o derrumbe.'),
        bullet('Verde: aviso meteorológico (viento, lluvia).'),
        p('Los puntos que titilan con un halo rojo son las emergencias más graves — son las que hay que atender primero.'),
        p('Si hace clic en un punto, se abre un cuadrito con el detalle: qué pasó, en qué sector, quién lo reportó y a qué hora.'),
        p('Al lado izquierdo del mapa hay una lista de tipos de eventos. Puede apagar los que no le interesen. Por ejemplo, si solo quiere ver incendios y mareas, apaga el resto y el mapa se limpia.'),
        p('Las alertas falsas no aparecen en el mapa. Si quiere verlas, prenda el botón que dice "Mostrar falsas" — aparecerán en gris claro para que se distingan de las de verdad.'),

        h('6. Cómo saber cuáles alertas son de verdad'),
        p('Cada alerta trae un sello que puede ser de tres tipos:'),
        bullet('Verificada (verde con un cheque): viene de una fuente oficial y se confirma que es real.'),
        bullet('Sin verificar (amarillo con un signo de exclamación): es un reporte que todavía no se ha confirmado con fuentes oficiales. Hay que esperar o revisar.'),
        bullet('Falsa (rojo con una equis): se revisó y no se pudo confirmar. No es real o ya pasó.'),
        p('Además, las alertas viejas se borran solas. Las de Bomberos y Carabineros duran 4 horas. Las de SENAPRED y SHOA duran 12 horas. Lo que pasó ayer o más atrás ya no aparece, porque ya no es vigente.'),
        p('Si quiere limpiar la pantalla y dejar solo lo de hoy, haga clic en el botón "Eliminar alertas no reales" que está en el panel del mapa. Eso borra las falsas y las que ya pasaron de tiempo.'),

        h('7. La campanita de avisos'),
        p('Arriba a la derecha hay una campanita. Cuando llegan alertas nuevas, la campanita muestra un numerito ámbar con la cantidad de avisos sin leer.'),
        p('Haga clic en la campanita para ver los últimos avisos. Se abre un panel con las alertas más recientes, cada una con su color y su hora.'),
        p('Los avisos no saltan en la pantalla como carteles molestosos. Todo se junta adentro de la campanita, así la pantalla queda tranquila.'),
        p('Si usted deja la página abierta pero minimizada y llega una emergencia grave, el computador le va a mandar una notificación nativa — como las de los mensajes. Así se entera aunque no esté mirando la pantalla. Para que esto funcione, cuando la página le pregunte si quiere permitir notificaciones, diga que sí.'),

        h('8. Las fichas de registro de operativo — para dejar registro'),
        p('Cuando hay una emergencia, la ley exige dejar un registro escrito. Ese registro se llama ficha de registro de operativo. Para llenarla:'),
        paso(1, 'Haga clic en "Fichas de Registro de Operativo" en el menú izquierdo.'),
        paso(2, 'En el formulario de la izquierda, escoja el nivel: Cardinal (comunal), Intermedia (regional) o Base (nacional).'),
        paso(3, 'Escriba la dirección y el sector donde pasó.'),
        paso(4, 'Ponga los números: cuántos damnificados, evacuados, heridos, fallecidos, viviendas afectadas.'),
        paso(5, 'Marque en el checklist qué instituciones participaron (Bomberos, Carabineros, SAMU, SENAPRED, etc.).'),
        paso(6, 'Escoja los recursos que se enviaron (carros bomba, ambulancias, patrullas, etc.).'),
        paso(7, 'Escriba el nombre de quien fiscaliza y cualquier nota útil.'),
        paso(8, 'Haga clic en el botón "Registrar ficha de registro de operativo".'),
        p('El sistema le asigna un número automático (FIB-2026-00001) y la ficha aparece en la lista del lado derecho. Ahí puede ver todas las fichas que se han registrado.'),

        h('9. Cómo bajar la información en archivos'),
        p('Arriba, en la barra superior, hay un botón verde-ámbar que dice "Exportar". Haga clic ahí y se abren cinco opciones:'),
        bullet('Excel: un archivo con los datos en tablas, para filtrar y ordenar. Sirve para análisis.'),
        bullet('Word: un informe escrito con la información del día, listo para imprimir o enviar.'),
        bullet('PowerPoint: una presentación con láminas para mostrar en una reunión.'),
        bullet('PDF: lo mismo que el Word pero en formato para imprimir.'),
        bullet('Guía instructiva: un manual más detallado del sistema, para tener de referencia.'),
        p('Escoja el formato que necesite y el archivo se baja solo a su computador. '),

        h('10. Lo que ve en el Panel principal'),
        p('Cuando entra a la página, lo primero que ve son cuatro tarjetas con números grandes:'),
        bullet('Total de alertas registradas.'),
        bullet('Activas en las últimas 24 horas.'),
        bullet('De alta severidad (emergencias).'),
        bullet('Fichas de Registro de Operativo registradas.'),
        p('Debajo hay un cuadro grande que dice "Incidentes Activos Reales de N registrados". Ese número es el más importante: le dice de todos los avisos guardados, cuántos siguen activos de verdad hoy. El resto ya pasó o era falso.'),
        p('Más abajo hay gráficos de barras y un círculo que muestran de dónde vienen las alertas y qué tipos son los más comunes.'),
        p('A la derecha está el panel de fuentes, con las seis instituciones que se monitorean. Cada una tiene un botón para prenderla o apagarla, y otro que dice "Simular" para forzar que emita una alerta de prueba.'),

        h('11. Resumen de botones útiles'),
        p('Estos son los botones que más va a usar:'),
        bullet('Campanita (arriba derecha): ver los últimos avisos.'),
        bullet('Exportar (arriba derecha): bajar archivos Excel, Word, PowerPoint o PDF.'),
        bullet('Sol/Luna (arriba derecha): cambiar entre modo claro y oscuro.'),
        bullet('Centrar última alerta (en el mapa): acercar el mapa al evento más reciente.'),
        bullet('Mostrar falsas (en el mapa): prender o apagar las alertas falsas del mapa.'),
        bullet('Verificar con fuentes reales (en el mapa): revisar si las alertas calzan con lo que publican las instituciones de verdad.'),
        bullet('Eliminar alertas no reales (en el mapa): borrar las falsas y las viejas.'),
        bullet('Purgar no vigentes (en la consola de filtraje): limpiar todo lo que ya no es de hoy.'),
        bullet('Simular (en el panel de fuentes): forzar que una fuente emita una alerta de prueba.'),
        bullet('Registrar ficha de registro de operativo (en la sección FIB): guardar el registro de una emergencia.'),

        h('12. En pocas palabras'),
        p('La página hace tres cosas: junta las alertas de seis instituciones en una sola pantalla; le dice cuáles son de verdad y cuáles no; y le deja bajar todo en archivos para informar. Si tiene una duda sobre algún botón, vuelva a esta guía y busque la sección que corresponda.'),

        new Paragraph({ spacing: { before: 400 } }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({
            text: 'VeltrixIntegra  |  Las Acacias 450 poniente paradero 12, Villa Alemana  |  veltrixintegra@gmail.com',
            size: 16, italics: true, color: c(BLUE.muted),
          })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: 'Ecosistema Digital 360  ·  2026', size: 14, color: c(BLUE.muted) })],
        }),
      ],
    }],
  });

  const buffer = await Packer.toBuffer(doc);
  const filename = 'Manual-de-Uso-COEP-Regional_VeltrixIntegra.docx';
  return new Response(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  });
}
