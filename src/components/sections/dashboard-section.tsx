'use client';

import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useAlerts } from '@/components/alert-context';
import { AlertCard } from '@/components/alert-card';
import { StatsCards } from '@/components/stats-cards';
const ChartsBlock = dynamic(() => import('@/components/charts-block').then(m => m.ChartsBlock), { loading: () => null })
const SourceStatusPanel = dynamic(() => import('@/components/source-status-panel').then(m => m.SourceStatusPanel), { loading: () => null })
const RegionalFilterConsole = dynamic(() => import('@/components/regional-filter-console').then(m => m.RegionalFilterConsole), { loading: () => null })
const ActiveIncidentsWidget = dynamic(() => import('@/components/active-incidents-widget').then(m => m.ActiveIncidentsWidget), { loading: () => null })
const OjoAguilaCompact = dynamic(() => import('@/components/ojo-aguila-player').then(m => m.OjoAguilaPlayer), { ssr: false, loading: () => null })
const YoutubeLiveWidget = dynamic(() => import('@/components/youtube-live-widget').then(m => m.YoutubeLiveWidget), { loading: () => null })
import dynamic from 'next/dynamic';
import { Loader2, MapPin } from 'lucide-react';

// Mapa cargado solo en cliente (Leaflet requiere window)
const MapView = dynamic(
  () => import('@/components/map-view').then((m) => m.MapView),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-teal-50/40 dark:bg-slate-900/40">
        <Loader2 className="h-6 w-6 animate-spin text-teal-600" />
      </div>
    ),
  }
);
import { ArrowRight, Radio } from 'lucide-react';
import type { SectionKey } from '@/components/app-shell';

export function DashboardSection({ onGoTo }: { onGoTo: (s: SectionKey) => void }) {
  const { liveAlerts, alerts, addHistoricalAlerts, connected } = useAlerts();
  const [loadedHistory, setLoadedHistory] = useState(false);

  // Cargar histórico inicial para tener contexto (no solo live WS)
  useEffect(() => {
    if (loadedHistory) return;
    void (async () => {
      try {
        const r = await fetch('/api/alerts?limit=20');
        if (r.ok) {
          const j = await r.json();
          if (Array.isArray(j.alerts)) addHistoricalAlerts(j.alerts);
        }
      } catch {}
      setLoadedHistory(true);
    })();
  }, [addHistoricalAlerts, loadedHistory]);

  // Mostrar primero liveAlerts, luego histórico sin duplicar
  const liveKeys = new Set(liveAlerts.map((a) => a.externalId + '|' + a.source));
  const historical = alerts.filter((a) => !liveKeys.has(a.externalId + '|' + a.source));
  const display = [...liveAlerts, ...historical].slice(0, 40);

  return (
    <div className="space-y-5">
      {/* KPIs */}
      <div className="grid gap-4 lg:grid-cols-4">
        <StatsCards />
      </div>

      {/* Widget de Incidentes Activos Reales (contraste: X activos de N registrados) */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <ActiveIncidentsWidget />
        </div>
        {/* Consola de filtraje temporal regional (TTL) */}
        <div className="lg:col-span-2">
          <RegionalFilterConsole />
        </div>
      </div>

      {/* Charts + Mapa + Feed */}
      <div className="grid gap-5 xl:grid-cols-3">
        <div className="xl:col-span-2 space-y-5">
          {/* Mapa georreferencial en el panel principal */}
          <Card className="overflow-hidden border-teal-200/50 dark:border-teal-800/40 p-0">
            <div className="flex items-center justify-between border-b border-teal-200/50 bg-gradient-to-r from-teal-50 to-amber-50 px-4 py-2.5 dark:border-teal-800/40 dark:from-teal-950/40 dark:to-amber-950/20">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-teal-600" />
                <h3 className="text-sm font-semibold text-foreground">Mapa de incidentes</h3>
                <Badge variant="outline" className="text-[10px]">{display.length} activos</Badge>
              </div>
              <Button size="sm" variant="ghost" onClick={() => onGoTo('mapa')} className="h-6 text-[10px]">
                Ver mapa completo <ArrowRight className="ml-1 h-3 w-3" />
              </Button>
            </div>
            <div className="h-[300px] w-full">
              <MapView
                alerts={display}
                mapRef={{ current: null } as any}
              />
            </div>
          </Card>

          <ChartsBlock />

          {/* Feed en vivo */}
          <Card className="overflow-hidden border-teal-200/50 dark:border-teal-800/40">
            <div className="flex items-center justify-between border-b border-teal-200/50 bg-gradient-to-r from-teal-50 to-amber-50 px-4 py-3 dark:border-teal-800/40 dark:from-teal-950/40 dark:to-amber-950/20">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                </span>
                <h3 className="text-sm font-semibold text-foreground">Feed de alertas en tiempo real</h3>
                <Badge variant="outline" className="text-[10px]">{display.length}</Badge>
              </div>
              <Button size="sm" variant="ghost" onClick={() => onGoTo('alertas')} className="h-7 text-[11px]">
                Ver todas <ArrowRight className="ml-1 h-3 w-3" />
              </Button>
            </div>
            <ScrollArea className="h-[460px] px-2">
              <div className="space-y-2 p-2">
                {display.length === 0 ? (
                  <div className="py-12 text-center">
                    <Radio className="mx-auto h-10 w-10 text-muted-foreground/50" />
                    <p className="mt-3 text-sm text-muted-foreground">
                      {connected ? 'Escuchando alertas…' : 'Conectando al servicio…'}
                    </p>
                    <p className="text-xs text-muted-foreground/70">
                      SENAPRED · CONAF · SHOA · Guardiamarina · CBV2 · Carabineros · Radios
                    </p>
                  </div>
                ) : (
                  display.map((a, i) => (
                    <AlertCard key={a.externalId + a.source + i} alert={a} />
                  ))
                )}
              </div>
            </ScrollArea>
          </Card>
        </div>

        {/* Sidebar derecho: estado de fuentes */}
        <div className="space-y-5">
          <SourceStatusPanel />
          <OjoAguilaCompact variant="compact" onOpenFull={() => onGoTo('ojo-aguila')} />
          <Card className="p-4 border-amber-200/60 bg-gradient-to-br from-amber-50 to-amber-50/30 dark:border-amber-700/40 dark:from-amber-950/30 dark:to-transparent">
            <p className="text-sm font-semibold text-foreground">¿Sabías que…?</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Las fichas <strong>Operativo</strong> son obligatorias en cada emergencia declarada
              (Ley 21.364 / DS 140). Registra a tiempo el afectado y los cuerpos involucrados.
            </p>
            <Button
              size="sm"
              className="mt-3 w-full bg-gradient-to-r from-teal-600 to-amber-500 text-white hover:opacity-90"
              onClick={() => onGoTo('fib')}
            >
              Registrar Operativo <ArrowRight className="ml-1 h-3 w-3" />
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
}
