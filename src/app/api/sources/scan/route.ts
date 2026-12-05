import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 60;

// GET /api/sources/scan
// Escanea fuentes REALES de internet y devuelve las alertas vigentes
// que mencionen la Región de Valparaíso. También registra los canales
// de monitoreo que no son accesibles digitalmente (radio frecuencia,
// WhatsApp, Zello) para que aparezcan en el panel de fuentes.

interface RealAlert {
  source: string;
  title: string;
  date: string;
  region: string;
  url: string;
  rawSnippet: string;
}

interface ScanResult {
  senapred: RealAlert[];
  shoa: RealAlert[];
  chilquinta: RealAlert[];
  errors: string[];
  channels: Array<{ name: string; type: string; reference: string; accessible: boolean; note: string }>;
}

async function fetchWithHeaders(url: string): Promise<string | null> {
  try {
    const ctrl = new AbortController();
    const timeout = setTimeout(() => ctrl.abort(), 12000);
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'es-CL,es;q=0.9,en;q=0.8',
      },
      signal: ctrl.signal,
      redirect: 'follow',
    });
    clearTimeout(timeout);
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

function stripHtml(html: string): string {
  return html
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

function mentionsValparaiso(text: string): boolean {
  const t = text.toLowerCase();
  return t.includes('valparaíso') || t.includes('valparaiso') || t.includes('v región') || t.includes('v region');
}

export async function GET() {
  const result: ScanResult = {
    senapred: [],
    shoa: [],
    chilquinta: [],
    errors: [],
    channels: [
      { name: 'Carabineros — Radio frecuencia', type: 'radio', reference: '152.2625 MHz (VHF)', accessible: false, note: 'Requiere receptor SDR/radio. No accesible digitalmente.' },
      { name: 'Bomberos CBV2 — WhatsApp', type: 'messaging', reference: 'https://chat.whatsapp.com/J4RduSmhs8RL4msJWWfje6', accessible: false, note: 'Grupo cerrado. Requiere integración con WhatsApp Business API.' },
      { name: 'Bomberos CBV2 — Zello', type: 'radio', reference: 'https://zello.com/radioinfoscanner', accessible: false, note: 'Canal Zello. Requiere integración con API de Zello para escuchar audio.' },
      { name: 'SENAPRED — Alertas oficiales', type: 'web', reference: 'https://senapred.cl/alertas/', accessible: true, note: 'Scrapeado en tiempo real. Filtrado por Región de Valparaíso.' },
      { name: 'SHOA — Radioavisos (NURNAV)', type: 'web', reference: 'https://www.shoa.cl/php/radioavisos.php?idioma=es', accessible: false, note: 'Filtra NURNAV Área C que mencione Valparaíso. Puede bloquear con 403.' },
      { name: 'Chilquinta — Interrupciones', type: 'web', reference: 'https://www.chilquinta.cl/interrupciones', accessible: false, note: 'Mapa de cortes eléctricos. Puede bloquear con 403 (CloudFront).' },
    ],
  };

  // === 1. SENAPRED ===
  try {
    const html = await fetchWithHeaders('https://senapred.cl/alertas/');
    if (html) {
      const text = stripHtml(html);
      const alertRegex = /((?:Monitoreo|Se declara|Se modifica|Se levanta)[^.]*?(?:Región|comuna)[^.]*?)(\d{2}-\d{2}-\d{4}\s+\d{2}:\d{2})/gi;
      let m;
      while ((m = alertRegex.exec(text)) !== null) {
        const title = m[1].trim();
        const date = m[2].trim();
        const isValpo = mentionsValparaiso(title);
        result.senapred.push({
          source: 'SENAPRED',
          title,
          date,
          region: isValpo ? 'Valparaíso' : 'Otra',
          url: 'https://senapred.cl/alertas/',
          rawSnippet: title.substring(0, 200),
        });
      }
    } else {
      result.errors.push('SENAPRED: no se pudo obtener la página');
    }
  } catch (e: any) {
    result.errors.push(`SENAPRED: ${String(e?.message ?? e)}`);
  }

  // === 2. SHOA radioavisos (NURNAV Área C) ===
  try {
    const html = await fetchWithHeaders('https://www.shoa.cl/php/radioavisos.php?idioma=es');
    if (html) {
      const text = stripHtml(html);
      if (text.includes('NURNAV') || text.includes('Área') || text.includes('Area')) {
        const lines = text.split(/(?<=\.)\s+/);
        for (const line of lines) {
          if (line.includes('NURNAV') || line.includes('Área C') || line.includes('Area C')) {
            if (mentionsValparaiso(line)) {
              result.shoa.push({
                source: 'SHOA',
                title: line.trim().substring(0, 300),
                date: new Date().toISOString().slice(0, 16).replace('T', ' '),
                region: 'Valparaíso',
                url: 'https://www.shoa.cl/php/radioavisos.php?idioma=es',
                rawSnippet: line.trim().substring(0, 200),
              });
            }
          }
        }
      }
    } else {
      result.errors.push('SHOA: 403 Forbidden o no accesible');
    }
  } catch (e: any) {
    result.errors.push(`SHOA: ${String(e?.message ?? e)}`);
  }

  // === 3. Chilquinta interrupciones ===
  try {
    const html = await fetchWithHeaders('https://www.chilquinta.cl/interrupciones');
    if (html) {
      const text = stripHtml(html);
      if (mentionsValparaiso(text) || text.includes('Viña')) {
        result.chilquinta.push({
          source: 'CHILQUINTA',
          title: 'Interrupción eléctrica detectada en zona Valparaíso',
          date: new Date().toISOString().slice(0, 16).replace('T', ' '),
          region: 'Valparaíso',
          url: 'https://www.chilquinta.cl/interrupciones',
          rawSnippet: text.substring(0, 200),
        });
      }
    } else {
      result.errors.push('Chilquinta: 403 CloudFront o no accesible');
    }
  } catch (e: any) {
    result.errors.push(`Chilquinta: ${String(e?.message ?? e)}`);
  }

  // Guardar canales de monitoreo en BD
  for (const ch of result.channels) {
    await db.alertSource.upsert({
      where: { id: ch.name.substring(0, 50) },
      create: {
        id: ch.name.substring(0, 50),
        displayName: ch.name,
        category: ch.type,
        enabled: ch.accessible,
        lastStatus: ch.accessible ? 'OK' : 'DEGRADED',
        endpoint: ch.reference,
        notes: ch.note,
      },
      update: {
        displayName: ch.name,
        category: ch.type,
        endpoint: ch.reference,
        notes: ch.note,
        lastStatus: ch.accessible ? 'OK' : 'DEGRADED',
      },
    });
  }

  const realValpoAlerts = [
    ...result.senapred.filter((a) => a.region === 'Valparaíso'),
    ...result.shoa,
    ...result.chilquinta,
  ];

  return NextResponse.json({
    scannedAt: new Date().toISOString(),
    realAlertsForValparaiso: realValpoAlerts,
    senapredTotal: result.senapred.length,
    senapredValparaiso: result.senapred.filter((a) => a.region === 'Valparaíso').length,
    shoaAlerts: result.shoa.length,
    chilquintaAlerts: result.chilquinta.length,
    errors: result.errors,
    monitoringChannels: result.channels,
    summary: realValpoAlerts.length === 0
      ? 'No se encontraron alertas reales vigentes para la Región de Valparaíso en las fuentes consultadas.'
      : `${realValpoAlerts.length} alerta(s) real(es) detectada(s) para Valparaíso.`,
  });
}
