import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const CACHE_TTL = 60000; // 60 segundos
let cache: { data: Record<string, unknown>; expiry: number; channel: string } | null = null;

const CHANNEL_RE = /^[A-Za-z0-9._-]{3,100}$/;

const BROWSER_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'es-CL,es;q=0.9,en;q=0.8',
  'Cookie': 'CONSENT=YES+cb; SOCS=CAI',
};

interface LiveResult {
  isLive: boolean;
  videoId: string | null;
  title: string;
  channelId: string;
  externalChannelId?: string | null;
  recentVideoIds?: string[];
  debug?: Record<string, unknown>;
}

function buildResponse(
  isLive: boolean,
  videoId: string | null,
  title: string,
  channelId: string,
  externalChannelId?: string | null,
  recentVideoIds?: string[],
): LiveResult {
  return { isLive, videoId, title, channelId, externalChannelId, recentVideoIds };
}

// ESTRATEGIA 1: RSS feed gratuito (no requiere API key)
async function detectViaRSS(channelId: string): Promise<LiveResult & { debugInfo: Record<string, unknown> }> {
  const debugInfo: Record<string, unknown> = { strategy: 'rss', channelId };
  try {
    // Si channelId empieza con UC, usarlo directamente; si no, buscar el handle
    let ucId = channelId;
    if (!channelId.startsWith('UC')) {
      // Es un handle como ProyectoOjosDeAguilaChile
      // Intentar obtener el UC desde el HTML del canal
      const res = await fetch(`https://www.youtube.com/@${channelId}`, {
        headers: BROWSER_HEADERS,
        signal: AbortSignal.timeout(8000),
      });
      const html = await res.text();
      const ucMatch = html.match(/"externalId":"(UC[a-zA-Z0-9_-]{22})"/);
      if (ucMatch) {
        ucId = ucMatch[1];
        debugInfo.resolvedUC = ucId;
      } else {
        debugInfo.error = 'No se pudo resolver UC desde handle';
        return { ...buildResponse(false, null, '', channelId), debugInfo };
      }
    }

    const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${ucId}`, {
      signal: AbortSignal.timeout(8000),
    });
    debugInfo.rssStatus = res.status;
    if (!res.ok) {
      debugInfo.error = `RSS devolvió ${res.status}`;
      return { ...buildResponse(false, null, '', channelId, ucId), debugInfo };
    }

    const xml = await res.text();
    // Extraer videoIds del RSS
    const videoIds: string[] = [];
    const vidRegex = /<yt:videoId>([a-zA-Z0-9_-]{11})<\/yt:videoId>/g;
    let m;
    while ((m = vidRegex.exec(xml)) !== null && videoIds.length < 5) {
      videoIds.push(m[1]);
    }
    debugInfo.rssVideoIds = videoIds;

    if (videoIds.length === 0) {
      debugInfo.error = 'RSS no devolvió videoIds';
      return { ...buildResponse(false, null, '', channelId, ucId), debugInfo };
    }

    // Extraer títulos
    const titleRegex = /<title>([^<]+)<\/title>/g;
    const titles: string[] = [];
    while ((m = titleRegex.exec(xml)) !== null && titles.length < 5) {
      titles.push(m[1]);
    }

    // Si hay YOUTUBE_API_KEY, usar videos.list para verificar liveBroadcastContent
    if (process.env.YOUTUBE_API_KEY) {
      return await checkLiveViaAPI(videoIds, channelId, ucId, titles, debugInfo);
    }

    // Sin API key: devolver los videoIds recientes para que el frontend los reproduzca
    return {
      ...buildResponse(false, videoIds[0], titles[0] || 'Video del canal', channelId, ucId, videoIds),
      debugInfo,
    };
  } catch (e: any) {
    debugInfo.error = String(e?.message ?? e);
    return { ...buildResponse(false, null, '', channelId), debugInfo };
  }
}

// ESTRATEGIA 2: YouTube Data API v3 (videos.list — cuesta 1 unidad)
async function checkLiveViaAPI(
  videoIds: string[],
  channelId: string,
  ucId: string,
  titles: string[],
  debugInfo: Record<string, unknown>,
): Promise<LiveResult & { debugInfo: Record<string, unknown> }> {
  debugInfo.strategy = 'rss+api';
  try {
    const apiKey = process.env.YOUTUBE_API_KEY!;
    const idsParam = videoIds.join(',');
    const res = await fetch(
      `https://www.googleapis.com/youtube/v3/videos?part=snippet,liveStreamingDetails&id=${idsParam}&key=${apiKey}`,
      { signal: AbortSignal.timeout(8000) },
    );
    debugInfo.apiStatus = res.status;
    if (!res.ok) {
      debugInfo.apiError = `API devolvió ${res.status}`;
      return { ...buildResponse(false, videoIds[0], titles[0] || 'Video del canal', channelId, ucId, videoIds), debugInfo };
    }

    const data = await res.json();
    const items = data.items || [];
    debugInfo.apiItems = items.length;

    for (const item of items) {
      if (item.snippet?.liveBroadcastContent === 'live') {
        debugInfo.liveVideoId = item.id;
        debugInfo.liveTitle = item.snippet?.title;
        return {
          ...buildResponse(true, item.id, item.snippet?.title || 'Transmisión en vivo', channelId, ucId, videoIds),
          debugInfo,
        };
      }
    }

    // Ninguno está en vivo: devolver el más reciente
    return {
      ...buildResponse(false, videoIds[0], titles[0] || 'Video del canal', channelId, ucId, videoIds),
      debugInfo,
    };
  } catch (e: any) {
    debugInfo.apiError = String(e?.message ?? e);
    return { ...buildResponse(false, videoIds[0], titles[0] || 'Video del canal', channelId, ucId, videoIds), debugInfo };
  }
}

// ESTRATEGIA 3 (respaldo): scraping HTML de /@canal/live
async function detectViaLivePage(channel: string): Promise<LiveResult & { debugInfo: Record<string, unknown> }> {
  const debugInfo: Record<string, unknown> = { strategy: 'html-live' };
  try {
    const res = await fetch(`https://www.youtube.com/@${channel}/live`, {
      headers: BROWSER_HEADERS,
      redirect: 'follow',
      signal: AbortSignal.timeout(10000),
    });
    debugInfo.youtubeStatus = res.status;
    const html = await res.text();
    debugInfo.consentPage = html.includes('CONSENT') && html.length < 5000;

    const canonicalMatch = html.match(/<link\s+rel="canonical"\s+href="https:\/\/www\.youtube\.com\/watch\?v=([a-zA-Z0-9_-]{11})"/i);
    const videoId = canonicalMatch ? canonicalMatch[1] : null;
    const isLive = html.includes('"isLiveNow":true');
    const metaTitleMatch = html.match(/<meta\s+name="title"\s+content="([^"]+)"/i);
    const externalIdMatch = html.match(/"externalId":"(UC[a-zA-Z0-9_-]{22})"/);

    return {
      ...buildResponse(isLive, videoId, metaTitleMatch?.[1] || '', channel, externalIdMatch?.[1]),
      debugInfo,
    };
  } catch (e: any) {
    debugInfo.error = String(e?.message ?? e);
    return { ...buildResponse(false, null, '', channel), debugInfo };
  }
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const channel = url.searchParams.get('channel') || 'ProyectoOjosDeAguilaChile';
  const wantDebug = url.searchParams.get('debug') === '1';

  if (!CHANNEL_RE.test(channel)) {
    return NextResponse.json({ error: 'Invalid channel parameter' }, { status: 400 });
  }

  if (cache && Date.now() < cache.expiry && cache.channel === channel) {
    const cached = { ...cache.data };
    if (wantDebug && cached.debug) (cached as any).debug = { ...cached.debug, cached: true };
    return NextResponse.json(cached);
  }

  // 1. RSS (principal)
  let result = await detectViaRSS(channel);

  // 2. HTML (respaldo si RSS no encontro videoIds)
  if (!result.recentVideoIds?.length && !result.videoId) {
    const r2 = await detectViaLivePage(channel);
    if (r2.videoId) result = r2;
  }

  const response: Record<string, unknown> = { ...result };
  delete (response as any).debugInfo;

  if (wantDebug) {
    response.debug = {
      ...result.debugInfo,
      youtubeStatus: result.debugInfo?.youtubeStatus,
      consentPage: result.debugInfo?.consentPage,
      winningStrategy: result.debugInfo?.strategy,
      hasApiKey: !!process.env.YOUTUBE_API_KEY,
    };
  }

  cache = { data: response, expiry: Date.now() + CACHE_TTL, channel };
  return NextResponse.json(response);
}
