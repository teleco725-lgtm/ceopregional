import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const CACHE_TTL = 20000; // 20 segundos — el frontend consulta cada 30s
let cache: { data: ReturnType<typeof buildResponse>; expiry: number } | null = null;

function buildResponse(isLive: boolean, videoId: string | null, title: string, channelId: string) {
  return { isLive, videoId, title, channelId };
}

// GET /api/sources/youtube-live?channel=ProyectoOjosDeAguilaChile
// SENTINEL: Verifica si el canal de YouTube está transmitiendo en vivo.
// Estrategias de detección (en orden de prioridad):
//   1. Buscar "isLive":true en el JSON embebido de la página /streams
//   2. Buscar badge "LIVE" o "EN VIVO" en el HTML
//   3. Buscar en la página principal del canal
export async function GET(req: Request) {
  const url = new URL(req.url);
  const channel = url.searchParams.get('channel') || 'ProyectoOjosDeAguilaChile';

  // Responder desde cache si es reciente
  if (cache && Date.now() < cache.expiry && cache.data.channelId === channel) {
    return NextResponse.json(cache.data);
  }

  const headers = {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'es-CL,es;q=0.9,en;q=0.8',
  };

  // Función auxiliar para extraer info de live del HTML de YouTube
  function extractLive(html: string): { videoId: string | null; title: string } {
    // Estrategia 1: JSON embebido — buscar videoId asociado a isLive:true
    const patterns = [
      /"videoId":"([a-zA-Z0-9_-]{11})"[^}]{0,500}"isLive":true/,
      /"isLive":true[^}]{0,500}"videoId":"([a-zA-Z0-9_-]{11})"/,
      /"videoId":"([a-zA-Z0-9_-]{11})"[^}]{0,500}"liveStream/i,
    ];
    for (const p of patterns) {
      const m = html.match(p);
      if (m) {
        // Buscar el título cerca del videoId
        const idx = html.indexOf(m[1]);
        const context = html.substring(Math.max(0, idx - 2000), idx + 2000);
        const titleMatch = context.match(/"title":\s*"((?:[^"\\]|\\.)*)"/);
        return {
          videoId: m[1],
          title: titleMatch ? decodeTitle(titleMatch[1]) : 'Transmisión en vivo',
        };
      }
    }

    // Estrategia 2: buscar badge LIVE en HTML visible
    if (/badge[ _-]?(style|type).{0,50}(LIVE|EN\s?VIVO)/i.test(html)) {
      // Intentar extraer videoId de enlaces a /watch?v=
      const watchMatch = html.match(/href="\/watch\?v=([a-zA-Z0-9_-]{11})"[^>]*aria-label="[^"]*(LIVE|EN VIVO|en vivo|live)/i);
      if (watchMatch) {
        return { videoId: watchMatch[1], title: 'Transmisión en vivo' };
      }
    }

    // Estrategia 3: JSON con "liveStreamOfflineSlate" (aparece cuando hay live)
    if (html.includes('liveStreamOfflineSlate')) {
      const vidMatch = html.match(/"videoId":"([a-zA-Z0-9_-]{11})"/);
      if (vidMatch) {
        return { videoId: vidMatch[1], title: 'Transmisión en vivo' };
      }
    }

    return { videoId: null, title: '' };
  }

  function decodeTitle(t: string): string {
    try {
      return t.replace(/\\u([\dA-Fa-f]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
              .replace(/\\n/g, ' ')
              .replace(/\\"/g, '"')
              .trim();
    } catch {
      return t;
    }
  }

  try {
    // 1. Intentar con la página /streams (lista de transmisiones del canal)
    let html = '';
    try {
      const res = await fetch(`https://www.youtube.com/@${channel}/streams`, {
        headers,
        signal: AbortSignal.timeout(10000),
      });
      if (res.ok) html = await res.text();
    } catch { /* continuar */ }

    let result = extractLive(html);

    // 2. Si no se encontró, intentar con la página principal del canal
    if (!result.videoId) {
      try {
        const res2 = await fetch(`https://www.youtube.com/@${channel}`, {
          headers,
          signal: AbortSignal.timeout(10000),
        });
        if (res2.ok) {
          const html2 = await res2.text();
          result = extractLive(html2);
        }
      } catch { /* continuar */ }
    }

    // 3. Si no se encontró, intentar con /live (redirige al live activo si existe)
    if (!result.videoId) {
      try {
        const res3 = await fetch(`https://www.youtube.com/@${channel}/live`, {
          headers,
          redirect: 'follow',
          signal: AbortSignal.timeout(10000),
        });
        if (res3.ok) {
          const finalUrl = res3.url;
          // Si la URL final contiene /watch?v=, hay un live activo
          const liveUrlMatch = finalUrl.match(/watch\?v=([a-zA-Z0-9_-]{11})/);
          if (liveUrlMatch) {
            const html3 = await res3.text();
            const titleMatch = html3.match(/<title>([^<]+)<\/title>/);
            const rawTitle = titleMatch ? titleMatch[1].replace(' - YouTube', '').trim() : '';
            result = {
              videoId: liveUrlMatch[1],
              title: rawTitle || 'Transmisión en vivo',
            };
          }
        }
      } catch { /* continuar */ }
    }

    const response = result.videoId
      ? buildResponse(true, result.videoId, result.title, channel)
      : buildResponse(false, null, '', channel);

    // Guardar en cache
    cache = { data: response, expiry: Date.now() + CACHE_TTL };

    return NextResponse.json(response);
  } catch {
    const response = buildResponse(false, null, '', channel);
    return NextResponse.json(response);
  }
}
