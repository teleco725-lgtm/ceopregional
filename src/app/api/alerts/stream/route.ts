import { getAlertEngine } from '@/lib/alert-engine';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 60; // Vercel: máximo 60s para funciones serverless

// GET /api/alerts/stream
// Server-Sent Events: stream de alertas en tiempo real.
// El motor de generación (alert-engine) vive dentro del proceso Next.js
// (singleton en globalThis), así que no depende de un mini-service externo.
export async function GET() {
  const engine = getAlertEngine();
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      let closed = false;
      const safeEnq = (chunk: string) => {
        if (closed) return;
        try { controller.enqueue(encoder.encode(chunk)); } catch { closed = true; }
      };

      // Flush inmediato para que el navegador dispare 'open'
      safeEnq(`: connected\n\n`);

      const send = (event: string, data: unknown) => {
        safeEnq(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      };

      const unsubscribe = engine.subscribe((event, payload) => {
        send(event, payload);
      });

      const keepalive = setInterval(() => safeEnq(`: keepalive\n\n`), 15000);

      // Cuando el stream se cancela (cliente se va), limpiar
      const cleanup = () => {
        closed = true;
        clearInterval(keepalive);
        unsubscribe();
        try { controller.close(); } catch {}
      };
      // Guardar cleanup para cancel()
      (controller as any).__cleanup = cleanup;
    },
    cancel() {
      const cleanup = (this as any).__cleanup;
      if (cleanup) cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
