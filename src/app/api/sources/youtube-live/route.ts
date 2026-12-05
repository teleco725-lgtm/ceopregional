import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// GET /api/sources/youtube-live?channel=ProyectoOjosDeAguilaChile
// Verifica si el canal de YouTube está transmitiendo en vivo.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const channel = url.searchParams.get('channel') || 'ProyectoOjosDeAguilaChile';

  try {
    // Scrapear la página del canal para buscar "EN VIVO"
    const res = await fetch(`https://www.youtube.com/@${channel}/streams`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0' },
    });
    const html = await res.text();

    // Buscar videoId de un live activo
    const liveMatch = html.match(/"videoId":"([a-zA-Z0-9_-]{11})"[^}]*"isLive":true/) ||
                      html.match(/"isLive":true[^}]*"videoId":"([a-zA-Z0-9_-]{11})"/) ||
                      html.match(/"videoId":"([a-zA-Z0-9_-]{11})"[^}]*"live"/i);

    // Buscar título del live
    const titleMatch = html.match(/"title":"([^"]+)"/);

    if (liveMatch) {
      return NextResponse.json({
        isLive: true,
        videoId: liveMatch[1],
        title: titleMatch ? titleMatch[1] : 'Transmisión en vivo',
        channelId: channel,
      });
    }

    return NextResponse.json({
      isLive: false,
      videoId: null,
      title: '',
      channelId: channel,
    });
  } catch {
    return NextResponse.json({
      isLive: false,
      videoId: null,
      title: '',
      channelId: channel,
    });
  }
}
