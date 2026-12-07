import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 90;

async function fetchWithHeaders(url: string): Promise<string | null> {
  try {
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 15000);
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'es-CL,es;q=0.9,en;q=0.8',
      },
      signal: ctrl.signal, redirect: 'follow',
    });
    clearTimeout(timeout);
    if (!res.ok) return null;
    return await res.text();
  } catch { return null; }
}

function stripHtml(html: string): string {
  return html.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, ' ').replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&aacute;/g, 'á').replace(/&eacute;/g, 'é').replace(/&iacute;/g, 'í').replace(/&oacute;/g, 'ó').replace(/&uacute;/g, 'ú').replace(/&ntilde;/g, 'ñ').replace(/\s+/g, ' ').trim();
}

const EMERGENCY_KEYWORDS = [
  'incendio','fuego','bomberos','accidente','choque','colisión','herido','fallecido','muerto',
  'damnificado','evacuación','evacuados','aluvión','derrumbe','inundación','anegamiento',
  'corte de luz','corte de agua','sin suministro','robo','asalto','tiroteo','rescate',
  'marejada','tsunami','sismo','terremoto','alerta','emergencia','explosión','fuga de gas',
  'contaminación','vertimiento','ruta cortada','paso cerrado','nieve','temporal','ventisca',
];

function isEmergencyNews(text: string): string[] {
  const lower = text.toLowerCase();
  return EMERGENCY_KEYWORDS.filter((kw) => lower.includes(kw));
}

function extractHeadlines(html: string, baseUrl: string): Array<{ title: string; url: string }> {
  const headlines: Array<{ title: string; url: string }> = [];
  // Buscar en h1-h6 y enlaces con texto (algunos sitios usan h4, h5, h6)
  const titleRegex = /<(?:h[1-6]|a[^>]*)[^>]*>([^<]{15,200})<\/(?:h[1-6]|a)>/gi;
  let m;
  while ((m = titleRegex.exec(html)) !== null && headlines.length < 80) {
    const title = m[1].trim();
    // Filtrar texto que parece titular (no navegación, no funciones JS)
    if (title.length > 15 && !title.includes('{') && !title.includes('function')
        && !title.includes('margin') && !title.includes('padding')
        && !headlines.some((h) => h.title === title)) {
      const urlMatch = html.substring(Math.max(0, m.index - 300), m.index + 300).match(/href="([^"]+)"/i);
      const url = urlMatch ? (urlMatch[1].startsWith('http') ? urlMatch[1] : baseUrl + urlMatch[1]) : baseUrl;
      headlines.push({ title, url });
    }
  }
  return headlines;
}

export async function POST(req: Request) {
  // Validar CRON_SECRET en Vercel
  if (process.env.CRON_SECRET) {
    const auth = req.headers.get('authorization') ?? '';
    if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
  }

  const results: { source: string; found: number; saved: number; error?: string }[] = [];
  const allAlerts: Array<{ source: string; title: string; url: string; keywords: string[] }> = [];
  const hoy = new Date().toISOString().slice(0, 10);

  // === 1. BioBioChile ===
  try {
    const html = await fetchWithHeaders('https://www.biobiochile.cl/lista/categorias/region-de-valparaiso');
    if (html) {
      const headlines = extractHeadlines(html, 'https://www.biobiochile.cl');
      const text = stripHtml(html);
      const lines = text.split(/(?<=[.!?])\s+/);
      let count = 0;
      for (const h of headlines) {
        const kw = isEmergencyNews(h.title);
        if (kw.length > 0) { allAlerts.push({ source: 'BioBioChile', title: h.title, url: h.url, keywords: kw }); count++; }
      }
      for (const line of lines) {
        if (line.length > 30 && line.length < 200) {
          const kw = isEmergencyNews(line);
          if (kw.length > 0 && !allAlerts.some((a) => a.title.includes(line.substring(0, 25)))) {
            allAlerts.push({ source: 'BioBioChile', title: line.trim().substring(0, 100), url: 'https://www.biobiochile.cl/lista/categorias/region-de-valparaiso', keywords: kw }); count++;
          }
        }
      }
      results.push({ source: 'BioBioChile', found: count, saved: 0 });
    } else { results.push({ source: 'BioBioChile', found: 0, saved: 0, error: 'No accesible' }); }
  } catch (e: any) { results.push({ source: 'BioBioChile', found: 0, saved: 0, error: String(e?.message ?? e) }); }

  // === 2. El Mercurio de Valparaíso ===
  try {
    const now = new Date();
    const url = `https://www.mercuriovalpo.cl/impresa/${now.getFullYear()}/${String(now.getMonth()+1).padStart(2,'0')}/${String(now.getDate()).padStart(2,'0')}/papel/`;
    const html = await fetchWithHeaders(url);
    if (html) {
      const headlines = extractHeadlines(html, 'https://www.mercuriovalpo.cl');
      let count = 0;
      for (const h of headlines) {
        const kw = isEmergencyNews(h.title);
        if (kw.length > 0) { allAlerts.push({ source: 'MercurioValpo', title: h.title, url: h.url, keywords: kw }); count++; }
      }
      results.push({ source: 'MercurioValpo', found: count, saved: 0 });
    } else { results.push({ source: 'MercurioValpo', found: 0, saved: 0, error: 'No accesible' }); }
  } catch (e: any) { results.push({ source: 'MercurioValpo', found: 0, saved: 0, error: String(e?.message ?? e) }); }

  // === 3. Soy Valparaíso ===
  try {
    const html = await fetchWithHeaders('https://www.soyvalparaiso.cl/');
    if (html) {
      const headlines = extractHeadlines(html, 'https://www.soyvalparaiso.cl');
      let count = 0;
      for (const h of headlines) {
        const kw = isEmergencyNews(h.title);
        if (kw.length > 0) { allAlerts.push({ source: 'SoyValparaiso', title: h.title, url: h.url, keywords: kw }); count++; }
      }
      results.push({ source: 'SoyValparaiso', found: count, saved: 0 });
    } else { results.push({ source: 'SoyValparaiso', found: 0, saved: 0, error: 'No accesible' }); }
  } catch (e: any) { results.push({ source: 'SoyValparaiso', found: 0, saved: 0, error: String(e?.message ?? e) }); }

  // === 3. Prensa Marga Marga ===
  try {
    const html = await fetchWithHeaders('https://prensamargamarga.cl/');
    if (html) {
      const headlines = extractHeadlines(html, 'https://prensamargamarga.cl');
      let count = 0;
      for (const h of headlines) {
        const kw = isEmergencyNews(h.title);
        if (kw.length > 0) { allAlerts.push({ source: 'PrensaMargaMarga', title: h.title, url: h.url, keywords: kw }); count++; }
      }
      results.push({ source: 'PrensaMargaMarga', found: count, saved: 0 });
    } else { results.push({ source: 'PrensaMargaMarga', found: 0, saved: 0, error: 'No accesible' }); }
  } catch (e: any) { results.push({ source: 'PrensaMargaMarga', found: 0, saved: 0, error: String(e?.message ?? e) }); }

  // === 4. Aconcagua News ===
  try {
    const html = await fetchWithHeaders('https://aconcaguanews.cl/');
    if (html) {
      const headlines = extractHeadlines(html, 'https://aconcaguanews.cl');
      let count = 0;
      for (const h of headlines) {
        const kw = isEmergencyNews(h.title);
        if (kw.length > 0) { allAlerts.push({ source: 'AconcaguaNews', title: h.title, url: h.url, keywords: kw }); count++; }
      }
      results.push({ source: 'AconcaguaNews', found: count, saved: 0 });
    } else { results.push({ source: 'AconcaguaNews', found: 0, saved: 0, error: 'No accesible' }); }
  } catch (e: any) { results.push({ source: 'AconcaguaNews', found: 0, saved: 0, error: String(e?.message ?? e) }); }

  // === 5. Aconcagua Al Día ===
  try {
    const html = await fetchWithHeaders('https://aconcaguaaldia.cl/');
    if (html) {
      const headlines = extractHeadlines(html, 'https://aconcaguaaldia.cl');
      let count = 0;
      for (const h of headlines) {
        const kw = isEmergencyNews(h.title);
        if (kw.length > 0) { allAlerts.push({ source: 'AconcaguaAlDia', title: h.title, url: h.url, keywords: kw }); count++; }
      }
      results.push({ source: 'AconcaguaAlDia', found: count, saved: 0 });
    } else { results.push({ source: 'AconcaguaAlDia', found: 0, saved: 0, error: 'No accesible' }); }
  } catch (e: any) { results.push({ source: 'AconcaguaAlDia', found: 0, saved: 0, error: String(e?.message ?? e) }); }

  // === 6. Radio Aconcagua ===
  try {
    const html = await fetchWithHeaders('https://radioaconcagua.cl/');
    if (html) {
      const headlines = extractHeadlines(html, 'https://radioaconcagua.cl');
      let count = 0;
      for (const h of headlines) {
        const kw = isEmergencyNews(h.title);
        if (kw.length > 0) { allAlerts.push({ source: 'RadioAconcagua', title: h.title, url: h.url, keywords: kw }); count++; }
      }
      results.push({ source: 'RadioAconcagua', found: count, saved: 0 });
    } else { results.push({ source: 'RadioAconcagua', found: 0, saved: 0, error: 'No accesible' }); }
  } catch (e: any) { results.push({ source: 'RadioAconcagua', found: 0, saved: 0, error: String(e?.message ?? e) }); }

  // === Guardar en BD ===
  // Mapeo de comunas de Valparaíso con coordenadas reales
  const COMUNA_COORDS: Record<string, { lat: number; lng: number; province: string }> = {
    'Viña del Mar': { lat: -33.024, lng: -71.55, province: 'Valparaíso' },
    'Valparaíso': { lat: -33.047, lng: -71.62, province: 'Valparaíso' },
    'Concón': { lat: -32.918, lng: -71.51, province: 'Valparaíso' },
    'Quilpué': { lat: -33.042, lng: -71.44, province: 'Marga-Marga' },
    'Villa Alemana': { lat: -33.024, lng: -71.37, province: 'Marga-Marga' },
    'Limache': { lat: -33.013, lng: -71.23, province: 'Marga-Marga' },
    'Olmué': { lat: -32.999, lng: -71.35, province: 'Marga-Marga' },
    'Casablanca': { lat: -33.319, lng: -71.42, province: 'Valparaíso' },
    'San Antonio': { lat: -33.61, lng: -71.61, province: 'San Antonio' },
    'Cartagena': { lat: -33.69, lng: -71.6, province: 'San Antonio' },
    'Quintero': { lat: -32.78, lng: -71.53, province: 'Valparaíso' },
    'Puchuncaví': { lat: -32.89, lng: -71.52, province: 'Valparaíso' },
    'La Calera': { lat: -32.79, lng: -71.19, province: 'Quillota' },
    'Quillota': { lat: -32.88, lng: -71.25, province: 'Quillota' },
    'Los Andes': { lat: -32.83, lng: -70.6, province: 'Los Andes' },
    'San Felipe': { lat: -32.75, lng: -70.72, province: 'San Felipe' },
    'Putaendo': { lat: -32.65, lng: -70.7, province: 'Los Andes' },
    'Santa María': { lat: -32.76, lng: -70.68, province: 'Los Andes' },
    'San Esteban': { lat: -32.78, lng: -70.55, province: 'Los Andes' },
    'Calle Larga': { lat: -32.92, lng: -70.52, province: 'Los Andes' },
    'Rinconada': { lat: -32.87, lng: -70.5, province: 'Los Andes' },
    'Llaillay': { lat: -32.84, lng: -70.95, province: 'San Felipe' },
    'Catemu': { lat: -32.89, lng: -71.0, province: 'San Felipe' },
    'Panquehue': { lat: -32.82, lng: -70.8, province: 'San Felipe' },
    'Reñaca': { lat: -32.975, lng: -71.546, province: 'Valparaíso' },
    'Achupallas': { lat: -33.042, lng: -71.536, province: 'Valparaíso' },
    'Miraflores': { lat: -32.99, lng: -71.537, province: 'Valparaíso' },
    'Placilla': { lat: -33.07, lng: -71.59, province: 'Valparaíso' },
  };

  // Extraer comuna del título de la noticia
  function extractCommuneFromTitle(title: string): string {
    const lower = title.toLowerCase();
    for (const comuna of Object.keys(COMUNA_COORDS)) {
      if (lower.includes(comuna.toLowerCase())) return comuna;
    }
    // Buscar sectores conocidos
    if (lower.includes('reñaca')) return 'Reñaca';
    if (lower.includes('achupallas')) return 'Achupallas';
    if (lower.includes('miraflores')) return 'Miraflores';
    if (lower.includes('placilla')) return 'Placilla';
    return 'Valparaíso'; // fallback
  }

  let totalSaved = 0;
  for (const a of allAlerts.slice(0, 30)) {
    const externalId = `PRESS-${a.source}-${hoy}-${totalSaved}`;
    const existing = await db.alert.findFirst({ where: { externalId }, select: { id: true } });
    if (!existing) {
      const kw = a.keywords.join(' ').toLowerCase();
      let category = 'OTRO'; let severity = 'AVISO';
      if (kw.includes('incendio')||kw.includes('fuego')) { category='INCENDIO'; severity='ALERTA'; }
      else if (kw.includes('sismo')||kw.includes('terremoto')) { category='SISMO'; severity='ALERTA'; }
      else if (kw.includes('marejada')||kw.includes('tsunami')) { category='MAREA'; severity='ALERTA'; }
      else if (kw.includes('aluvión')||kw.includes('derrumbe')) { category='ALUVION'; severity='EMERGENCIA'; }
      else if (kw.includes('accidente')||kw.includes('choque')) { category='ANTHROPIC'; severity='ALERTA'; }
      else if (kw.includes('herido')||kw.includes('fallecido')||kw.includes('muerto')) { category='ANTHROPIC'; severity='EMERGENCIA'; }
      else if (kw.includes('corte')||kw.includes('sin suministro')) { category='ANTHROPIC'; severity='AVISO'; }
      else if (kw.includes('rescate')) { category='RESCATE'; severity='ALERTA'; }
      else if (kw.includes('temporal')||kw.includes('lluvia')||kw.includes('nieve')) { category='METEO'; severity='AVISO'; }

      // Extraer comuna del título y usar coordenadas reales
      const commune = extractCommuneFromTitle(a.title);
      const coords = COMUNA_COORDS[commune] ?? { lat: -33.024, lng: -71.55, province: 'Valparaíso' };

      await db.alert.create({
        data: {
          externalId,
          source: 'RADIOS',
          category: category as any, severity: severity as any,
          status: 'ACTIVA',
          title: a.title.substring(0, 200),
          description: `Noticia real de prensa regional (${a.source}). Palabras clave: ${a.keywords.join(', ')}. URL: ${a.url}`,
          region: 'Valparaíso', province: coords.province, commune,
          latitude: coords.lat, longitude: coords.lng,
          verificationStatus: 'verified',
          verificationNote: `Noticia real de prensa regional (${a.source}). Comuna: ${commune}.`,
          verificationConfidence: 0.85,
          rawPayload: JSON.stringify({ source: a.source, url: a.url, keywords: a.keywords, commune }),
        },
      });
      totalSaved++;
    }
  }

  const totalInDb = await db.alert.count();

  return NextResponse.json({
    message: 'Escaneo de prensa regional completado',
    scannedAt: new Date().toISOString(),
    totalNewsFound: allAlerts.length,
    totalSaved, totalInDb,
    sources: results,
    newsDetails: allAlerts.slice(0, 15).map((a) => ({ source: a.source, title: a.title, keywords: a.keywords })),
  });
}
