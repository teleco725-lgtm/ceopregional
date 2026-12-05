'use client';

import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Youtube, Radio, ExternalLink, Loader2 } from 'lucide-react';

interface LiveData {
  isLive: boolean;
  videoId: string | null;
  title: string;
  channelId: string;
}

// Widget de YouTube en vivo — Canal "Proyecto Ojos de Águila Chile"
// Muestra el live cuando el canal está transmitiendo.
export function YoutubeLiveWidget() {
  const [live, setLive] = useState<LiveData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkLive = async () => {
      try {
        // El canal de YouTube: @ProyectoOjosDeAguilaChile
        // YouTube no tiene API pública sin key, pero podemos embeber el live
        // El ID del canal se puede obtener de la URL
        const channelId = 'ProyectoOjosDeAguilaChile';

        // Intentar obtener si hay un live activo via scrape
        const res = await fetch(`/api/sources/youtube-live?channel=${channelId}`, { method: 'GET' });
        if (res.ok) {
          const j = await res.json();
          setLive(j);
        } else {
          setLive({ isLive: false, videoId: null, title: '', channelId });
        }
      } catch {
        setLive({ isLive: false, videoId: null, title: '', channelId: 'ProyectoOjosDeAguilaChile' });
      }
      setLoading(false);
    };
    checkLive();
    const i = setInterval(checkLive, 60000); // cada 1 min
    return () => clearInterval(i);
  }, []);

  if (loading) {
    return (
      <Card className="p-4 border-red-200/50 dark:border-red-800/40">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-red-600" />
          Buscando transmisión en vivo...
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

      {live?.isLive && live.videoId ? (
        <div className="aspect-video w-full bg-black">
          <iframe
            src={`https://www.youtube.com/embed/${live.videoId}?autoplay=1&mute=1`}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="h-full w-full"
            title="Ojo de Águila En Vivo"
          />
        </div>
      ) : (
        <div className="p-6 text-center">
          <Radio className="mx-auto h-8 w-8 text-muted-foreground/40" />
          <p className="mt-2 text-xs text-muted-foreground">
            No hay transmisión en vivo ahora mismo
          </p>
          <p className="text-[10px] text-muted-foreground/60">
            Cuando el canal inicie un live, aparecerá aquí automáticamente
          </p>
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
