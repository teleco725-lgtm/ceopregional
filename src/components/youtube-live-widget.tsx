'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Youtube, Radio, ExternalLink, Loader2, Volume2, VolumeX, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { useNotificationPermission } from '@/hooks/use-notification-permission';

interface LiveData {
  isLive: boolean;
  videoId: string | null;
  title: string;
  channelId: string;
  externalChannelId?: string | null;
  debug?: Record<string, unknown>;
}

const CHECK_INTERVAL = 30000;

export function YoutubeLiveWidget() {
  const [live, setLive] = useState<LiveData | null>(null);
  const [loading, setLoading] = useState(true);
  const [muted, setMuted] = useState(true); // siempre empieza muteado
  const [checking, setChecking] = useState(false);
  const [lastCheck, setLastCheck] = useState<Date | null>(null);

  const wasLiveRef = useRef(false);
  const { notifyIfHidden, permission, requestNotifyPermission } = useNotificationPermission();

  const checkLive = useCallback(async () => {
    setChecking(true);
    try {
      const channel = 'ProyectoOjosDeAguilaChile';
      const res = await fetch(`/api/sources/youtube-live?channel=${channel}`, { method: 'GET' });
      if (res.ok) {
        const j: LiveData = await res.json();
        setLive(j);

        // SENTINEL: detectar transición no-live → live
        if (j.isLive && !wasLiveRef.current) {
          toast.success('Ojo de Águila está EN VIVO', {
            description: j.title || 'Transmisión en vivo detectada automáticamente',
            duration: 10000,
            action: { label: 'Ver', onClick: () => window.focus() },
          });
          notifyIfHidden({
            title: 'Ojo de Águila EN VIVO',
            body: j.title || 'El canal inició una transmisión en vivo.',
            tag: 'youtube-live-start',
            requireInteraction: true,
          });
          // No activar sonido: el navegador bloquea autoplay con sonido.
          // El usuario lo activa manualmente con el botón.
        } else if (!j.isLive && wasLiveRef.current) {
          toast.info('Transmisión de Ojo de Águila finalizada', {
            description: 'El canal ya no está en vivo',
            duration: 5000,
          });
        }

        wasLiveRef.current = j.isLive;
      } else {
        setLive({ isLive: false, videoId: null, title: '', channelId: 'ProyectoOjosDeAguilaChile' });
        wasLiveRef.current = false;
      }
    } catch {
      setLive((prev) => prev ?? { isLive: false, videoId: null, title: '', channelId: 'ProyectoOjosDeAguilaChile' });
    }
    setLoading(false);
    setChecking(false);
    setLastCheck(new Date());
  }, [notifyIfHidden]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void checkLive();
    const i = setInterval(() => void checkLive(), CHECK_INTERVAL);

    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void checkLive();
      }
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      clearInterval(i);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [checkLive]);

  const iframeSrc = live?.isLive && live.videoId
    ? `https://www.youtube.com/embed/${live.videoId}?autoplay=1&mute=${muted ? 1 : 0}&rel=0&modestbranding=1&playsinline=1`
    : null;

  if (loading) {
    return (
      <Card className="p-4 border-red-200/50 dark:border-red-800/40">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-red-600" />
          Inicializando sentinel de YouTube...
        </div>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden border-red-200/50 dark:border-red-800/40">
      <div className="flex items-center justify-between border-b border-red-200/50 bg-gradient-to-r from-red-50 to-amber-50 px-4 py-2.5 dark:border-red-800/40 dark:from-red-950/40 dark:to-amber-950/20">
        <div className="flex items-center gap-2">
          <Youtube className="h-4 w-4 text-red-600" />
          <h3 className="text-sm font-semibold text-foreground">Ojo de Águila — En Vivo</h3>
          {live?.isLive ? (
            <Badge className="text-[10px] bg-red-600 text-white animate-pulse">
              <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-white" />
              EN VIVO
            </Badge>
          ) : (
            <Badge variant="outline" className="text-[10px]">Sin transmisión</Badge>
          )}
          <span
            className={`inline-flex items-center gap-1 text-[9px] text-muted-foreground ${checking ? 'opacity-100' : 'opacity-50'}`}
            title={`Sentinel activo — verificando cada 30s. Última: ${lastCheck?.toLocaleTimeString('es-CL') ?? '—'}`}
          >
            <RefreshCw className={`h-2.5 w-2.5 ${checking ? 'animate-spin text-teal-600' : 'text-teal-500'}`} />
            sentinel
          </span>
        </div>
        <a
          href="https://www.youtube.com/@ProyectoOjosDeAguilaChile"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[10px] text-muted-foreground hover:text-red-600"
        >
          Ver canal <ExternalLink className="inline h-2.5 w-2.5" />
        </a>
      </div>

      {live?.isLive && live.videoId && iframeSrc ? (
        <div className="relative aspect-video w-full bg-black">
          <iframe
            key={live.videoId}
            src={iframeSrc}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
            className="h-full w-full"
            title="Ojo de Águila En Vivo"
          />
          <div className="absolute top-2 right-2 flex gap-1">
            <button
              onClick={() => setMuted(!muted)}
              className="grid h-7 w-7 place-items-center rounded-full bg-black/60 text-white backdrop-blur transition-colors hover:bg-black/80"
              title={muted ? 'Activar sonido' : 'Silenciar'}
              aria-label={muted ? 'Activar sonido' : 'Silenciar'}
            >
              {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            </button>
          </div>
          {live.title && (
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent px-3 py-2">
              <p className="truncate text-xs font-medium text-white">{live.title}</p>
            </div>
          )}
          {/* Enlace directo al video si el iframe no carga */}
          <a
            href={`https://www.youtube.com/watch?v=${live.videoId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute top-2 left-2 rounded-full bg-black/60 px-2 py-0.5 text-[9px] text-white opacity-70 backdrop-blur transition-opacity hover:opacity-100"
          >
            Ver en YouTube <ExternalLink className="inline h-2 w-2" />
          </a>
        </div>
      ) : (
        <div className="p-6 text-center">
          <div className="relative">
            <Radio className="mx-auto h-8 w-8 text-muted-foreground/40" />
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal-400 opacity-70" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-teal-500" />
            </span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">No hay transmisión en vivo ahora mismo</p>
          <p className="text-[10px] text-muted-foreground/60">
            El sentinel monitorea el canal cada 30 segundos. Cuando inicie un live, se reproducirá aquí automáticamente (muteado; activa el sonido con el botón).
          </p>
          {permission === 'default' && (
            <Button size="sm" variant="outline" className="mt-2 text-[10px] h-7" onClick={() => void requestNotifyPermission()}>
              Activar notificaciones
            </Button>
          )}
          <a href="https://www.youtube.com/@ProyectoOjosDeAguilaChile" target="_blank" rel="noopener noreferrer">
            <Button size="sm" variant="outline" className="mt-3 text-[11px]">
              <Youtube className="mr-1 h-3 w-3 text-red-600" />
              Ir al canal
            </Button>
          </a>
        </div>
      )}
    </Card>
  );
}
