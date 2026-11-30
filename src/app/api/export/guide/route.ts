import {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType,
  Table, TableRow, TableCell, WidthType, BorderStyle, ShadingType,
  PageOrientation, convertInchesToTwip, TabStopType, TabStopPosition,
} from 'docx';
import { MUNI_COLORS } from '@/lib/export-styling';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const c = (hex: string) => hex.replace('#', '');

function heading(text: string, level: (typeof HeadingLevel)[keyof typeof HeadingLevel] = HeadingLevel.HEADING_1) {
  return new Paragraph({
    heading: level,
    spacing: { before: 300, after: 150 },
    children: [new TextRun({ text, bold: true, color: c(MUNI_COLORS.tealDark), size: level === HeadingLevel.HEADING_1 ? 28 : 24 })],
  });
}

function para(text: string, opts: { bold?: boolean; italic?: boolean } = {}) {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { after: 120, line: 320 },
    children: [new TextRun({ text, size: 22, color: c(MUNI_COLORS.black), bold: opts.bold, italics: opts.italic })],
  });
}

function bullet(text: string) {
  return new Paragraph({
    spacing: { after: 80, line: 300 },
    bullet: { level: 0 },
    children: [new TextRun({ text, size: 22, color: c(MUNI_COLORS.black) })],
  });
}

function spacer() {
  return new Paragraph({ spacing: { before: 200 } });
}

// GET /api/export/guide
// Genera un instructivo .docx con el formato VeltrixIntegra, tono humanizado y didáctico.
export async function GET() {
  const doc = new Document({
    creator: 'VeltrixIntegra',
    title: 'Guía Operativa CEOP Regional',
    description: 'Instructivo del sistema CEOP Regional',
    styles: {
      default: {
        document: {
          run: { font: 'Calibri', size: 22 },
        },
      },
    },
    sections: [{
      properties: {
        page: {
          margin: convertInchesToTwip(0.9),
          size: { orientation: PageOrientation.PORTRAIT },
        },
      },
      children: [
        // ===== PORTADA (formato VeltrixIntegra) =====
        new Paragraph({ spacing: { before: 2400 } }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: '2026', size: 18, color: c(MUNI_COLORS.slateLight) })],
        }),
        new Paragraph({ spacing: { before: 600 } }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 100 },
          children: [new TextRun({ text: 'Guía Operativa del Sistema', size: 44, bold: true, color: c(MUNI_COLORS.teal) })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 200 },
          children: [new TextRun({ text: 'CEOP Regional', size: 52, bold: true, color: c(MUNI_COLORS.tealDark) })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { after: 600 },
          children: [new TextRun({ text: 'Centro de Operaciones de Emergencias — Región de Valparaíso', size: 22, color: c(MUNI_COLORS.slate) })],
        }),
        // Banda empresa
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [new TableRow({
            children: [
              new TableCell({
                shading: { type: ShadingType.SOLID, color: c(MUNI_COLORS.teal), fill: c(MUNI_COLORS.teal) },
                children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'VeltrixIntegra  |  Las Acacias 450 poniente paradero 12, Villa Alemana', size: 18, color: 'FFFFFF', bold: true })] })],
              }),
            ],
          })],
        }),
        new Paragraph({ spacing: { before: 80 } }),
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [new TableRow({
            children: [
              new TableCell({
                shading: { type: ShadingType.SOLID, color: c(MUNI_COLORS.amber), fill: c(MUNI_COLORS.amber) },
                children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: 'Autor: Claudio Urbina Vargas', size: 18, color: 'FFFFFF', bold: true })] })],
              }),
            ],
          })],
        }),
        new Paragraph({ spacing: { before: 800 } }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: 'Ecosistema Digital 360', size: 20, italics: true, color: c(MUNI_COLORS.amberDark) })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ text: 'veltrixintegra@gmail.com', size: 18, color: c(MUNI_COLORS.slate) })],
        }),

        // ===== 1. ¿Qué es este sistema? =====
        new Paragraph({ pageBreakBefore: true }),
        heading('1. ¿Qué es este sistema, en palabras simples?'),
        para('El CEOP Regional es una pantalla digital que junta en un solo lugar los avisos de emergencia que emiten distintas instituciones de la Región de Valparaíso. En vez de tener abiertas ocho páginas web distintas o estar pendiente de varias radios a la vez, el operador abre esta plataforma y ve todo junto, ordenado por importancia y hora.'),
        para('Imagine una sala de control donde van llegando los partes de SENAPRED, CONAF, SHOA, Bomberos de Viña, Carabineros, la Dirección de Emergencia municipal, la Guardiamarina y los reportes ciudadanos de radioaficionados. Cada aviso aparece al instante, con un color según su gravedad y un punto en el mapa que muestra dónde pasó.'),
        para('Lo más útil del sistema es que separa lo verdadero de lo falso. Los avisos de fuentes oficiales llegan marcados como verificados, los reportes ciudadanos quedan pendientes de revisión, y los que no se logran confirmar se descartan solos cuando pasa el tiempo. Así la pantalla no se llena de ruido viejo.'),

        // ===== 2. La pantalla principal =====
        heading('2. La pantalla que ve al entrar'),
        para('Al abrir el sistema, lo primero que aparece es el panel principal. Tiene estas partes:'),
        bullet('Arriba: una barra con el nombre de la sección activa, un buscador, el botón para cambiar entre modo claro y oscuro, la campanita de avisos y un botón verde-ámbar que dice "Exportar".'),
        bullet('Al lado izquierdo: un menú con cinco opciones — Panel principal, Mapa georreferencial, Alertas en vivo, Fichas de Registro de Operativo y Cumplimiento legal. Haga clic en cualquiera para cambiar de vista.'),
        bullet('En el centro: tarjetas con cifras (total de alertas, activas en las últimas 24 horas, de alta severidad y fichas de registro de operativo registradas).'),
        bullet('Debajo de las cifras: un widget grande que muestra "Incidentes Activos Reales de N registrados". Ese número es el que importa: de todos los avisos guardados, solo algunos siguen vigentes hoy.'),
        bullet('Más abajo: gráficos de barras y un gráfico circular con la distribución por fuente y por severidad.'),
        bullet('A la derecha: el panel de fuentes, donde se ven las 8 instituciones que se monitorean, con su estado (operativa, degradada) y un interruptor para prender o apagar cada una.'),
        spacer(),

        // ===== 3. Las fuentes =====
        heading('3. Las fuentes que monitoreamos'),
        para('El sistema escucha ocho canales distintos. Cada uno tiene su color y su estilo de comunicación:'),
        bullet('SENAPRED — el servicio oficial del Estado. Sus avisos son la voz de autoridad regional. Marcan el tono: si SENAPRED declara alerta para Valparaíso, las demás fuentes se ajustan a eso.'),
        bullet('CONAF / COGRID — detecta focos de calor por satélite (los incendios forestales). CONAF se guía por SENAPRED: si SENAPRED no tiene alerta activa, CONAF no emite. Así no hay falsos positivos de incendio.'),
        bullet('SHOA — informa los niveles de marea (alta, media, baja) con alturas en metros sobre el nivel del mar. Cuando hay marea alta, restringe el tránsito costero.'),
        bullet('Guardiamarina (Directemar) — operaciones marítimas: rescates, contaminación costera, avisos de viento para navegar.'),
        bullet('CBV2 — Bomberos de Viña del Mar. Despachos a incendios estructurales, fugas de gas, rescates. Estilo operativo: unidades desplegadas, coordinación con SAMU y Carabineros.'),
        bullet('Carabineros — accidentes de tránsito, alteraciones de orden público, búsquedas de personas.'),
        bullet('Radios comunitarias — reportes de radioaficionados y radios de barrio. Son la voz ciudadana: llegan rápido pero hay que verificarlos. Un 15% resulta ser falsa alarma.'),
        bullet('Dirección de Emergencia y Seguridad (Municipalidad de Viña) — evacuaciones preventivas, cortes de tránsito, activación de refugios, operativos de seguridad en eventos masivos.'),
        spacer(),

        // ===== 4. El mapa =====
        heading('4. El mapa de emergencias'),
        para('La sección "Mapa georreferencial" muestra un mapa de la Región de Valparaíso con puntos de color según el tipo de evento. Cada punto es una alerta con su ubicación real.'),
        para('Cómo usarlo:'),
        bullet('Los puntos rojos son incendios, los celestes son mareas, los morados son sismos, los cafés son aluviones, los verdes son avisos meteorológicos.'),
        bullet('Los puntos que titilan con un halo rojo son emergencias de alta gravedad — son los que requieren atención inmediata.'),
        bullet('Haga clic en un punto para ver el detalle: qué pasó, en qué sector, qué fuente lo reportó y cuándo.'),
        bullet('Al lado izquierdo del mapa hay una lista de capas. Puede apagar y prender tipos de evento (por ejemplo, ver solo incendios y mareas, ocultar el resto).'),
        bullet('Las alertas marcadas como falsas NO aparecen en el mapa por defecto. Si quiere verlas, prenda el interruptor "Mostrar falsas" — aparecerán en gris y atenuadas, para que se distingan de las reales.'),
        bullet('Hay tres botones útiles: "Centrar última alerta" (acerca el mapa al evento más reciente), "Verificar con fuentes reales" (un análisis que compara cada aviso con cómo comunican de verdad las instituciones) y "Eliminar alertas no reales" (borra las que no se lograron corroborar).'),
        spacer(),

        // ===== 5. Verdaderas vs falsas =====
        heading('5. Cómo sabe el sistema cuáles son verdaderas y cuáles falsas'),
        para('Este es el punto más delicado y el sistema lo resuelve con tres capas de filtrado:'),
        para('Primera capa — la fuente. Los avisos de instituciones oficiales (SENAPRED, CONAF, SHOA, Bomberos, Carabineros, Guardiamarina y la Dirección Municipal) llegan marcados como verificados. Los reportes ciudadanos de radios quedan como "sin verificar".', { bold: true }),
        para('Segunda capa — el contenido. Un análisis automático revisa si el texto del aviso calza con cómo comunica de verdad esa institución. Por ejemplo, un reporte ciudadano que diga "emergencia catastrófica" es sospechoso: los ciudadanos no declaran emergencias, eso lo hace SENAPRED. Esos avisos se marcan como posibles falsos.'),
        para('Tercera capa — el tiempo. Todo aviso tiene una fecha de vencimiento. Las emergencias operacionales (Bomberos, Carabineros) vencen a las 4 horas. Los boletines oficiales (SENAPRED, CONAF, SHOA) duran 12 horas. Lo que pasó ayer o la semana pasada se borra solo, porque ya no está activo hoy.'),
        para('El resultado: la pantalla solo muestra lo que importa ahora. No se llena de ruido viejo ni de falsas alarmas.'),
        spacer(),

        // ===== 6. La campanita =====
        heading('6. La campanita de avisos'),
        para('Arriba a la derecha hay una campanita. Cuando llegan avisos nuevos, la campanita muestra un numerito ámbar con la cantidad de alertas sin leer.'),
        para('Si hace clic en la campanita, se abre un panel desplegable con las últimas 30 alertas. Cada una tiene una franja de color según su gravedad, un ícono del tipo de evento, el nombre de la fuente, el sector y hace cuánto llegó.'),
        para('Las alertas no saltan como carteles en la pantalla (eso sería molesto). Todo se acumula adentro de la campanita. Si usted deja la pestaña del navegador abierta pero minimizada y llega una alerta de emergencia, el sistema le manda una notificación nativa del computador — así se entera aunque no esté mirando la pantalla.'),
        spacer(),

        // ===== 7. Fichas de Registro de Operativo =====
        heading('7. Las fichas de registro de operativo — el registro obligatorio'),
        para('Cuando se declara una emergencia, la ley (DS 140 del SENAPRED) exige llenar una ficha de registro de operativo. Es el documento que deja constancia de qué pasó, cuánta gente se vio afectada y qué instituciones participaron.'),
        para('En la sección "Fichas de Registro de Operativo" del menú izquierdo, hay un formulario con estos campos:'),
        bullet('Nivel: Cardinal (comunal), Intermedia (regional) o Base (nacional).'),
        bullet('Dirección y sector operativo del evento.'),
        bullet('Conteo de damnificados, evacuados, heridos, fallecidos, viviendas afectadas y servicios públicos con corte.'),
        bullet('Lista de instituciones involucradas: un checklist con 18 cuerpos (Municipalidad, SENAPRED, Carabineros, PDI, Bomberos, SAMU, Hospital, Directemar, SHOA, CONAF, empresas de servicios, Ejército, etc.).'),
        bullet('Recursos desplegados: carros bomba, ambulancias, patrullas, helicópteros, etc.'),
        bullet('Encargado de fiscalizar y notas operativas.'),
        para('Al guardar, el sistema le asigna un número correlativo (FIB-2026-00001, 00002, etc.) y la ficha queda visible en el listado del lado derecho.'),
        spacer(),

        // ===== 8. Exportación =====
        heading('8. Cómo sacar la información en archivos'),
        para('El botón "Exportar" del header permite bajar la información en cuatro formatos profesionales, todos con los colores de la CEOP Regional:'),
        bullet('Excel (.xlsx) — un libro con 8 hojas: resumen, alertas detalladas, por fuente, por tipo, mareas, fichas de registro de operativo, cumplimiento legal y por comuna. Sirve para filtrar y ordenar datos.'),
        bullet('Word (.docx) — un informe ejecutivo con portada, cifras, análisis por fuente y tipo, mareas, fichas, marco legal y conclusiones. El texto está redactado para que se entienda sin tecnicismos.'),
        bullet('PowerPoint (.pptx) — una presentación de 10 láminas para mostrar en una reunión: portada, fuentes, cifras, resumen, gráficos de barras, tipos de eventos, mareas, fichas, marco legal y conclusiones.'),
        bullet('PDF — lo mismo que el Word pero en formato imprimible, con pie de página en cada hoja.'),
        spacer(),

        // ===== 9. Filtrado temporal =====
        heading('9. Por qué desaparecen alertas antiguas'),
        para('El sistema tiene una consola que se llama "Filtraje Regional". Su trabajo es simple: revisar todas las alertas guardadas y dejar solo las que siguen activas hoy.'),
        para('La regla es así:'),
        bullet('Si una alerta es de hoy y no han pasado más de 4 horas (para Bomberos y Carabineros) o 12 horas (para SENAPRED, CONAF y SHOA), se queda.'),
        bullet('Si es de ayer o de la semana pasada, se borra. Ya no es vigente.'),
        bullet('El widget grande que dice "Incidentes Activos Reales de N registrados" muestra ese contraste: de todo lo que hay guardado, solo una parte sigue activa hoy.'),
        para('El botón "Purgar no vigentes" hace la limpieza. Antes de borrar, la consola muestra el motivo: "Purgado: excede umbral de 4 horas para CBV2. Han pasado 6,2 horas." Así uno sabe por qué se fue.'),
        spacer(),

        // ===== 10. Marco legal =====
        heading('10. Las leyes que respeta el sistema'),
        para('El sistema está enmarcado en la normativa chilena de emergencias y protección de datos:'),
        bullet('Ley 21.364 — crea el SENAPRED y el Sistema Nacional de Prevención y Respuesta ante Desastres. Es la ley madre de todo esto.'),
        bullet('Decreto Supremo 140 — el reglamento del SENAPRED. Define los niveles de alerta y las fichas de registro de operativo obligatorias.'),
        bullet('Ley 19.628 — protege los datos personales de víctimas y damnificados. El acceso a las fichas de registro de operativo está restringido al personal autorizado.'),
        bullet('Ley 21.663 — marco nacional de ciberseguridad. Este sistema se considera un servicio de importancia vital para emergencias.'),
        bullet('Ley 18.046 — régimen jurídico de los Cuerpos de Bomberos.'),
        spacer(),

        // ===== Cierre =====
        heading('11. En resumen'),
        para('El CEOP Regional hace tres cosas bien: junta en una sola pantalla lo que antes estaba disperso en ocho lugares; separa lo verdadero de lo falso con tres capas de filtrado (fuente, contenido y tiempo); y deja exportar todo en formatos profesionales para informar a las autoridades.'),
        para('Si tiene dudas sobre cómo usar alguna función, revise las secciones de esta guía. Y si encuentra una alerta que debería ser falsa y el sistema no la marcó, use el botón "Verificar con fuentes reales" del mapa para forzar el análisis.'),
        spacer(),

        // ===== Pie =====
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 400 },
          children: [new TextRun({
            text: 'VeltrixIntegra  |  Las Acacias 450 poniente paradero 12, Villa Alemana  |  veltrixintegra@gmail.com',
            size: 16, italics: true, color: c(MUNI_COLORS.slateLight),
          })],
        }),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          children: [new TextRun({
            text: 'Ecosistema Digital 360  ·  2026',
            size: 14, color: c(MUNI_COLORS.slateLight),
          })],
        }),
      ],
    }],
  });

  const buffer = await Packer.toBuffer(doc);
  const filename = 'Guia-Operativa-CEOP-Regional_VeltrixIntegra.docx';
  return new Response(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  });
}
