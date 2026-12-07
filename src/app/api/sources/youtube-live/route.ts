import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const CACHE_TTL = 20000;
let cache: { data: Record<string, unknown>; expiry: number; channel: string } | null = null;

const CHANNEL_RE = /^[A-Za-z0-9._-]{3,100}$/;

const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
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
  debug?: Record<string, unknown>;
}

function buildResponse(
  isLive: boolean,
  videoId: string | null,
  title: string,
  channelId: string,
  externalChannelId?: string | null,
): LiveResult {
  return { isLive, videoId, title, channelId, externalChannelId };
}

// ESTRATEGIA PRINCIPAL: fetch /@canal/live, extraer canonical + isLiveNow
async function detectViaLivePage(channel: string): Promise<LiveResult & { debugInfo: Record<string, unknown> }> {
  const debugInfo: Record<string, unknown> = { strategy: 'live-page' };
  try {
    const res = await fetch(`https://www.youtube.com/@${channel}/live`, {
      headers: BROWSER_HEADERS,
      redirect: 'follow',
      signal: AbortSignal.timeout(10000),
    });
    debugInfo.youtubeStatus = res.status;
    const html = await res.text();
    debugInfo.htmlLength = html.length;
    debugInfo.consentPage = html.includes('CONSENT') && html.length < 5000;

    // videoId desde <link rel="canonical" href="https://www.youtube.com/watch?v=XXXXXXXXXXX">
    const canonicalMatch = html.match(/<link\s+rel="canonical"\s+href="https:\/\/www\.youtube\.com\/watch\?v=([a-zA-Z0-9_-]{11})"/i);
    const videoId = canonicalMatch ? canonicalMatch[1] : null;
    debugInfo.canonicalVideoId = videoId;

    // isLiveNow: solo transmisiones activas (excluye upcoming/programadas)
    const isLive = html.includes('"isLiveNow":true');
    debugInfo.isLiveNow = isLive;

    // Título: <meta name="title" content="..."> o videoDetails
    const metaTitleMatch = html.match(/<meta\s+name="title"\s+content="([^"]+)"/i);
    const videoDetailsMatch = html.match(/"videoDetails":\{[^}]*"title":"((?:[^"\\]|\\.)*)"/);
    const title = metaTitleMatch
      ? metaTitleMatch[1]
      : videoDetailsMatch
        ? videoDetailsMatch[1].replace(/\\u([\dA-Fa-f]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
        : '';

    // externalId (UC...) del canal
    const externalIdMatch = html.match(/"externalId":"(UC[a-zA-Z0-9_-]{22})"/);
    const channelIdMatch = html.match(/"channelId":"(UC[a-zA-Z0-9_-]{22})"/);
    const externalChannelId = externalIdMatch ? externalIdMatch[1] : channelIdMatch ? channelIdMatch[1] : null;

    return {
      ...buildResponse(isLive, videoId, title, channel, externalChannelId),
      debugInfo,
    };
  } catch (e: any) {
    debugInfo.error = String(e?.message ?? e);
    return { ...buildResponse(false, null, '', channel), debugInfo };
  }
}

// ESTRATEGIA RESPALDO 1: /streams con JSON embebido
async function detectViaStreamsPage(channel: string): Promise<LiveResult & { debugInfo: Record<string, unknown> }> {
  const debugInfo: Record<string, unknown> = { strategy: 'streams-page' };
  try {
    const res = await fetch(`https://www.youtube.com/@${channel}/streams`, {
      headers: BROWSER_HEADERS,
      signal: AbortSignal.timeout(10000),
    });
    debugInfo.youtubeStatus = res.status;
    const html = await res.text();

    const patterns = [
      /"videoId":"([a-zA-Z0-9_-]{11})"[^}]{0,500}"isLiveNow":true/,
      /"isLiveNow":true[^}]{0,500}"videoId":"([a-zA-Z0-9_-]{11})"/,
      /"videoId":"([a-zA-Z0-9_-]{11})"[^}]{0,500}"isLive":true/,
    ];
    for (const p of patterns) {
      const m = html.match(p);
      if (m) {
        const idx = html.indexOf(m[1]);
        const ctx = html.substring(Math.max(0, idx - 2000), idx + 2000);
        const titleMatch = ctx.match(/"title":\s*"((?:[^"\\]|\\.)*)"/);
        const externalIdMatch = html.match(/"externalId":"(UC[a-zA-Z0-9_-]{22})"/);
        return {
          ...buildResponse(true, m[1], titleMatch ? titleMatch[1] : 'Transmisión en vivo', channel, externalIdMatch?.[1]),
          debugInfo: { ...debugInfo, matched: true },
        };
      }
    }
    return { ...buildResponse(false, null, '', channel), debugInfo: { ...debugInfo, matched: false } };
  } catch (e: any) {
    debugInfo.error = String(e?.message ?? e);
    return { ...buildResponse(false, null, '', channel), debugInfo };
  }
}

// ESTRATEGIA RESPALDO 2: badge LIVE visible en HTML
async function detectViaBadge(channel: string): Promise<LiveResult & { debugInfo: Record<string, unknown> }> {
  const debugInfo: Record<string, unknown> = { strategy: 'badge' };
  try {
    const res = await fetch(`https://www.youtube.com/@${channel}`, {
      headers: BROWSER_HEADERS,
      signal: AbortSignal.timeout(10000),
    });
    const html = await res.text();
    const watchMatch = html.match(/href="\/watch\?v=([a-zA-Z0-9_-]{11})"[^>]*aria-label="[^"]*(LIVE|EN VIVO|en vivo|live)/i);
    if (watchMatch) {
      return { ...buildResponse(true, watchMatch[1], 'Transmisión en vivo', channel), debugInfo: { ...debugInfo, matched: true } };
    }
    return { ...buildResponse(false, null, '', channel), debugInfo: { ...debugInfo, matched: false } };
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

  // 1. Estrategia principal: /live
  let result = await detectViaLivePage(channel);

  // 2. Respaldo: /streams
  if (!result.videoId) {
    const r2 = await detectViaStreamsPage(channel);
    if (r2.videoId) result = r2;
  }

  // 3. Respaldo: badge
  if (!result.videoId) {
    const r3 = await detectViaBadge(channel);
    if (r3.videoId) result = r3;
  }

  const response: Record<string, unknown> = { ...result };
  delete (response as any).debugInfo;

  if (wantDebug) {
    response.debug = {
      ...result.debugInfo,
      youtubeStatus: result.debugInfo?.youtubeStatus,
      consentPage: result.debugInfo?.consentPage,
      winningStrategy: result.debugInfo?.strategy,
    };
  }

  cache = { data: response, expiry: Date.now() + CACHE_TTL, channel };
  return NextResponse.json(response);
}
