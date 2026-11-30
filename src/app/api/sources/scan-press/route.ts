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

export async function POST() {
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

  // === Guardar en BD ===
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

      await db.alert.create({
        data: {
          externalId,
          source: 'RADIOS',
          category: category as any, severity: severity as any,
          status: 'ACTIVA',
          title: a.title.substring(0, 200),
          description: `Noticia real de prensa regional (${a.source}). Palabras clave: ${a.keywords.join(', ')}. URL: ${a.url}`,
          region: 'Valparaíso', province: 'Valparaíso', commune: 'Valparaíso',
          latitude: -33.024, longitude: -71.55,
          verificationStatus: 'verified',
          verificationNote: `Noticia real de prensa regional (${a.source})`,
          verificationConfidence: 0.85,
          rawPayload: JSON.stringify({ source: a.source, url: a.url, keywords: a.keywords }),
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
