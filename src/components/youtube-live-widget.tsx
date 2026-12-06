'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Youtube, Radio, ExternalLink, Loader2, Eye, Volume2, VolumeX, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { useNotificationPermission } from '@/hooks/use-notification-permission';

interface LiveData {
  isLive: boolean;
  videoId: string | null;
  title: string;
  channelId: string;
}

const CHECK_INTERVAL = 30000; // 30 segundos — modo sentinel

// Widget de YouTube en vivo — Canal "Proyecto Ojos de Águila Chile"
// Funciona como SENTINEL: monitorea el canal cada 30 segundos.
// Si detecta una transmisión en vivo, la reproduce automáticamente
// en esta sección y dispara una notificación nativa.
export function YoutubeLiveWidget() {
  const [live, setLive] = useState<LiveData | null>(null);
  const [loading, setLoading] = useState(true);
  const [muted, setMuted] = useState(true);
  const [wasLive, setWasLive] = useState(false);
  const [checking, setChecking] = useState(false);
  const [lastCheck, setLastCheck] = useState<Date | null>(null);
  const lastCheckRef = useRef<Date | null>(null);
  const { notifyIfHidden, permission, requestNotifyPermission } = useNotificationPermission();

  const checkLive = useCallback(async () => {
    setChecking(true);
    try {
      const channelId = 'ProyectoOjosDeAguilaChile';
      const res = await fetch(`/api/sources/youtube-live?channel=${channelId}`, { method: 'GET' });
      if (res.ok) {
        const j: LiveData = await res.json();
        setLive(j);

        // SENTINEL: detectar transición de "no live" a "live"
        if (j.isLive && !wasLive) {
          // El canal acaba de iniciar transmisión
          toast.success('🟡 Ojo de Águila está EN VIVO', {
            description: j.title || 'Transmisión en vivo detectada automáticamente',
            duration: 10000,
            action: {
              label: 'Ver',
              onClick: () => window.focus(),
            },
          });
          // Notificación nativa si la página está oculta
          notifyIfHidden({
            title: '🟡 Ojo de Águila EN VIVO',
            body: j.title || 'El canal inició una transmisión en vivo. Se está reproduciendo en el panel.',
            tag: 'youtube-live-start',
            requireInteraction: true,
          });
          // Auto-play con sonido al detectar live
          setMuted(false);
        } else if (!j.isLive && wasLive) {
          // El canal terminó la transmisión
          toast.info('Transmisión de Ojo de Águila finalizada', {
            description: 'El canal ya no está en vivo',
            duration: 5000,
          });
        }

        setWasLive(j.isLive);
      } else {
        setLive({ isLive: false, videoId: null, title: '', channelId: 'ProyectoOjosDeAguilaChile' });
        setWasLive(false);
      }
    } catch {
      setLive((prev) => prev ?? { isLive: false, videoId: null, title: '', channelId: 'ProyectoOjosDeAguilaChile' });
    }
    setLoading(false);
    setChecking(false);
    lastCheckRef.current = new Date();
    setLastCheck(new Date());
  }, [wasLive, notifyIfHidden]);

  useEffect(() => {
    // Primera verificación inmediata
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void checkLive();

    // SENTINEL: verificar cada 30 segundos
    const i = setInterval(() => {
      void checkLive();
    }, CHECK_INTERVAL);

    // Verificar cuando la pestaña vuelve a estar visible
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        const lastCheck = lastCheckRef.current;
        const elapsed = lastCheck ? Date.now() - lastCheck.getTime() : Infinity;
        // Si pasaron más de 30 segundos desde la última verificación
        if (elapsed > CHECK_INTERVAL) {
          void checkLive();
        }
      }
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      clearInterval(i);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [checkLive]);

  const iframeSrc = live?.isLive && live.videoId
    ? `https://www.youtube.com/embed/${live.videoId}?autoplay=1&mute=${muted ? 1 : 0}&rel=0&modestbranding=1`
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
      {/* Header con estado del sentinel */}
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
          {/* Indicador del sentinel */}
          <span
            className={`inline-flex items-center gap-1 text-[9px] text-muted-foreground ${checking ? 'opacity-100' : 'opacity-50'}`}
            title={`Sentinel activo — verificando cada 30s. Última: ${lastCheck?.toLocaleTimeString('es-CL') ?? '—'}`}
          >
            <RefreshCw className={`h-2.5 w-2.5 ${checking ? 'animate-spin text-teal-600' : 'text-teal-500'}`} />
            sentinel
          </span>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="https://www.youtube.com/@ProyectoOjosDeAguilaChile"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[10px] text-muted-foreground hover:text-red-600"
          >
            Ver canal <ExternalLink className="inline h-2.5 w-2.5" />
          </a>
        </div>
      </div>

      {/* Reproductor en vivo */}
      {live?.isLive && live.videoId && iframeSrc ? (
        <div className="relative aspect-video w-full bg-black">
          <iframe
            key={live.videoId}
            src={iframeSrc}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="h-full w-full"
            title="Ojo de Águila En Vivo"
          />
          {/* Controles superpuestos */}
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
          {/* Título del live */}
          {live.title && (
            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent px-3 py-2">
              <p className="truncate text-xs font-medium text-white">{live.title}</p>
            </div>
          )}
          {/* Banner de auto-reproducción */}
          <div className="absolute top-2 left-2 rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white shadow-lg">
            <Eye className="mr-1 inline h-3 w-3" />
            AUTO
          </div>
        </div>
      ) : (
        <div className="p-6 text-center">
          <div className="relative">
            <Radio className="mx-auto h-8 w-8 text-muted-foreground/40" />
            {/* Punto pulsante del sentinel */}
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal-400 opacity-70" />
              <span className="relative inline-flex h-3 w-3 rounded-full bg-teal-500" />
            </span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            No hay transmisión en vivo ahora mismo
          </p>
          <p className="text-[10px] text-muted-foreground/60">
            El sentinel monitorea el canal cada 30 segundos.
            Cuando inicie un live, se reproducirá aquí automáticamente.
          </p>
          {/* Estado del permiso de notificaciones */}
          {permission === 'default' && (
            <Button
              size="sm"
              variant="outline"
              className="mt-2 text-[10px] h-7"
              onClick={() => void requestNotifyPermission()}
            >
              Activar notificaciones
            </Button>
          )}
          <a
            href="https://www.youtube.com/@ProyectoOjosDeAguilaChile"
            target="_blank"
            rel="noopener noreferrer"
          >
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
