'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Youtube, Volume2, VolumeX, ExternalLink, Loader2, Maximize2 } from 'lucide-react';
import { toast } from 'sonner';
import { useNotificationPermission } from '@/hooks/use-notification-permission';

interface LiveData {
  isLive: boolean;
  videoId: string | null;
  title: string;
  channelId: string;
  externalChannelId?: string | null;
  recentVideoIds?: string[];
}

const CHECK_INTERVAL = 60000; // 60s

/**
 * Componente reutilizable del reproductor de Ojo de Águila.
 * - Si está en vivo: reproduce la transmisión.
 * - Si no está en vivo: reproduce los últimos videos del canal en loop.
 * - NUNCA queda vacío ni muestra solo un link.
 * - mute=1 siempre al cargar; el usuario activa sonido con clic.
 *
 * Props:
 *   - variant: 'full' (sección completa) | 'compact' (panel principal)
 *   - onOpenFull: callback para navegar a la sección completa
 */
export function OjoAguilaPlayer({
  variant = 'full',
  onOpenFull,
}: {
  variant?: 'full' | 'compact';
  onOpenFull?: () => void;
}) {
  const channelHandle = process.env.NEXT_PUBLIC_YT_CHANNEL_ID || 'ProyectoOjosDeAguilaChile';
  const [live, setLive] = useState<LiveData | null>(null);
  const [loading, setLoading] = useState(true);
  const [muted, setMuted] = useState(true);
  const [lastCheck, setLastCheck] = useState<Date | null>(null);
  const wasLiveRef = useRef(false);
  const { notifyIfHidden } = useNotificationPermission();

  const checkLive = useCallback(async () => {
    try {
      const res = await fetch(`/api/sources/youtube-live?channel=${channelHandle}`, { method: 'GET' });
      if (res.ok) {
        const j: LiveData = await res.json();
        setLive(j);

        if (j.isLive && !wasLiveRef.current) {
          toast.success('Ojo de Águila está EN VIVO', {
            description: j.title || 'Transmisión detectada automáticamente',
            duration: 10000,
          });
          notifyIfHidden({
            title: 'Ojo de Águila EN VIVO',
            body: j.title || 'El canal inició una transmisión en vivo.',
            tag: 'youtube-live',
            requireInteraction: true,
          });
        } else if (!j.isLive && wasLiveRef.current) {
          toast.info('Transmisión finalizada', { duration: 5000 });
        }
        wasLiveRef.current = j.isLive;
      }
    } catch {}
    setLoading(false);
    setLastCheck(new Date());
  }, [channelHandle, notifyIfHidden]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void checkLive();
    const i = setInterval(() => void checkLive(), CHECK_INTERVAL);
    return () => clearInterval(i);
  }, [checkLive]);

  // Construir URL del iframe — NUNCA vacío
  let iframeSrc: string;
  let badgeLabel: string;
  let badgeClass: string;

  if (live?.isLive && live.videoId) {
    // EN VIVO
    iframeSrc = `https://www.youtube.com/embed/${live.videoId}?autoplay=1&mute=${muted ? 1 : 0}&playsinline=1&rel=0`;
    badgeLabel = 'EN VIVO';
    badgeClass = 'bg-red-600 text-white animate-pulse';
  } else if (live?.externalChannelId) {
    // NO en vivo: reproducir últimos videos del canal (uploads playlist)
    const uploadsList = 'UU' + live.externalChannelId.substring(2);
    iframeSrc = `https://www.youtube.com/embed/videoseries?list=${uploadsList}&autoplay=1&mute=${muted ? 1 : 0}&loop=1&playsinline=1&rel=0`;
    badgeLabel = 'Videos del canal';
    badgeClass = 'bg-slate-500 text-white';
  } else {
    // Fallback: canal directo
    iframeSrc = `https://www.youtube.com/embed?listType=user_uploads&list=${channelHandle}&autoplay=1&mute=${muted ? 1 : 0}&loop=1&playsinline=1&rel=0`;
    badgeLabel = 'Videos del canal';
    badgeClass = 'bg-slate-500 text-white';
  }

  if (loading) {
    return (
      <Card className={`p-4 border-red-200/50 dark:border-red-800/40 ${variant === 'full' ? '' : 'min-h-[200px]'}`}>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-red-600" />
          Conectando con Ojo de Águila...
        </div>
      </Card>
    );
  }

  const isFull = variant === 'full';

  return (
    <Card className="overflow-hidden border-red-200/50 dark:border-red-800/40">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-red-200/50 bg-gradient-to-r from-red-50 to-amber-50 px-4 py-2.5 dark:border-red-800/40 dark:from-red-950/40 dark:to-amber-950/20">
        <div className="flex items-center gap-2">
          <Youtube className="h-4 w-4 text-red-600" />
          <h3 className="text-sm font-semibold text-foreground">Ojo de Águila</h3>
          <Badge className={`text-[10px] ${badgeClass}`}>
            {badgeLabel}
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          {!isFull && onOpenFull && (
            <Button size="sm" variant="ghost" className="h-7 text-[10px]" onClick={onOpenFull}>
              <Maximize2 className="mr-1 h-3 w-3" />
              Pantalla completa
            </Button>
          )}
          <a
            href={live?.videoId ? `https://www.youtube.com/watch?v=${live.videoId}` : `https://www.youtube.com/@${channelHandle}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[10px] text-muted-foreground hover:text-red-600"
          >
            YouTube <ExternalLink className="inline h-2.5 w-2.5" />
          </a>
        </div>
      </div>

      {/* Reproductor — SIEMPRE presente, nunca vacío */}
      <div className={`relative ${isFull ? 'aspect-video' : 'aspect-video'} w-full bg-black`}>
        <iframe
          key={live?.videoId || 'playlist'}
          src={iframeSrc}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          className="h-full w-full"
          title="Ojo de Águila — Transmisión"
        />
        {/* Control de sonido */}
        <button
          onClick={() => setMuted(!muted)}
          className="absolute top-2 right-2 grid h-8 w-8 place-items-center rounded-full bg-black/60 text-white backdrop-blur transition-colors hover:bg-black/80"
          title={muted ? 'Activar sonido' : 'Silenciar'}
          aria-label={muted ? 'Activar sonido' : 'Silenciar'}
        >
          {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        </button>
        {/* Etiqueta de estado */}
        <div className="absolute top-2 left-2">
          {live?.isLive ? (
            <span className="rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white shadow-lg animate-pulse">
              ● EN VIVO
            </span>
          ) : (
            <span className="rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur">
              Última transmisión / videos del canal
            </span>
          )}
        </div>
        {/* Título */}
        {live?.title && (
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent px-3 py-2">
            <p className="truncate text-xs font-medium text-white">{live.title}</p>
          </div>
        )}
      </div>

      {/* Footer con botón secundario */}
      {isFull && (
        <div className="flex items-center justify-between px-4 py-2 border-t border-red-200/50 dark:border-red-800/40">
          <p className="text-[10px] text-muted-foreground">
            Sentinel cada 60s · Última verificación: {lastCheck?.toLocaleTimeString('es-CL') ?? '—'}
          </p>
          <a href={`https://www.youtube.com/@${channelHandle}`} target="_blank" rel="noopener noreferrer">
            <Button size="sm" variant="outline" className="h-7 text-[10px]">
              <Youtube className="mr-1 h-3 w-3 text-red-600" />
              Ver en YouTube
            </Button>
          </a>
        </div>
      )}
    </Card>
  );
}
