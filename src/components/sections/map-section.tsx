'use client';

import { useEffect, useMemo, useState, useRef } from 'react';
import dynamic from 'next/dynamic';
import type L from 'leaflet';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useAlerts } from '@/components/alert-context';
import { AlertCard } from '@/components/alert-card';
import {
  DISASTER_TYPES, SOURCE_META, SEVERITY_META, CATEGORY_LABELS,
} from '@/lib/alert-types';
import type { AlertCategory } from '@/lib/alert-types';
import { Layers, MapPin, Crosshair, Loader2, Eye, EyeOff, AlertTriangle, Globe, CheckCircle2, Trash2, Radio, Newspaper } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { useState as useSt } from 'react';

// Cargar el mapa solo en cliente - Leaflet requiere `window`
const MapView = dynamic(
  () => import('@/components/map-view').then((m) => m.MapView),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-teal-50/40 dark:bg-slate-900/40">
        <Loader2 className="h-8 w-8 animate-spin text-teal-600" />
        <span className="ml-2 text-sm text-muted-foreground">Cargando mapa…</span>
      </div>
    ),
  }
);

export function MapSection() {
  const { alerts, liveAlerts, addHistoricalAlerts } = useAlerts();
  const [loadedHistory, setLoadedHistory] = useState(false);
  const [activeTypes, setActiveTypes] = useState<Set<AlertCategory>>(
    new Set(DISASTER_TYPES.map((t) => t.id as AlertCategory))
  );
  const [selectedAlert, setSelectedAlert] = useState<typeof alerts[number] | null>(null);
  const [flyTo, setFlyTo] = useState<[number, number] | null>(null);
  const [showFalse, setShowFalse] = useState(false); // por defecto OCULTAR falsas en el mapa
  const [realityChecking, setRealityChecking] = useSt(false);
  const [scanning, setScanning] = useSt(false);
  const [purging, setPurging] = useSt(false);
  const [pressValidating, setPressValidating] = useSt(false);
  const mapRef = useRef<L.Map | null>(null);

  // Cargar histórico
  useEffect(() => {
    if (loadedHistory) return;
    void (async () => {
      try {
        const r = await fetch('/api/alerts?limit=500');
        if (r.ok) {
          const j = await r.json();
          if (Array.isArray(j.alerts)) addHistoricalAlerts(j.alerts);
        }
      } catch {}
      setLoadedHistory(true);
    })();
  }, [addHistoricalAlerts, loadedHistory]);

  // Combinar alerts (live + histórico deduped)
  const allAlerts = useMemo(() => {
    const seen = new Set<string>();
    return [...liveAlerts, ...alerts].filter((a) => {
      const k = a.externalId + '|' + a.source;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }, [alerts, liveAlerts]);

  // Filtrar por tipos activos + SOLO verificadas (validadas con prensa regional)
  const visibleAlerts = useMemo(() => {
    return allAlerts.filter((a) => {
      if (!activeTypes.has(a.category)) return false;
      // SOLO mostrar alertas verificadas (validadas con prensa real)
      if (a.verificationStatus !== 'verified') return false;
      return true;
    });
  }, [allAlerts, activeTypes]);

  // Conteo de falsas excluidas
  const falseExcludedCount = useMemo(() => {
    return allAlerts.filter((a) => a.verificationStatus === 'false' && activeTypes.has(a.category)).length;
  }, [allAlerts, activeTypes]);

  const focusOnLatest = () => {
    const latest = liveAlerts[0] ?? visibleAlerts[0];
    if (!latest) return;
    setFlyTo([latest.latitude, latest.longitude]);
    setSelectedAlert(latest);
  };

  const toggleType = (t: AlertCategory) => {
    setActiveTypes((prev) => {
      const next = new Set(prev);
      if (next.has(t)) next.delete(t); else next.add(t);
      return next;
    });
  };

  const typeColor = (cat: AlertCategory): string =>
    DISASTER_TYPES.find((t) => t.id === cat)?.color ?? '#475569';

  return (
    <div className="grid gap-4 lg:grid-cols-4">
      {/* Controles / leyenda */}
      <div className="space-y-3 lg:col-span-1">
        <Card className="p-4 border-teal-200/50 dark:border-teal-800/40">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
              <Layers className="h-4 w-4 text-teal-600" />
              Capas por tipo
            </h3>
            <Button
              size="sm"
              variant="ghost"
              onClick={() =>
                setActiveTypes(new Set(DISASTER_TYPES.map((t) => t.id as AlertCategory)))
              }
              className="h-6 text-[10px]"
            >
              Todas
            </Button>
          </div>
          <div className="mt-3 space-y-1.5">
            {DISASTER_TYPES.map((t) => {
              const active = activeTypes.has(t.id as AlertCategory);
              const count = allAlerts.filter((a) => a.category === t.id).length;
              return (
                <button
                  key={t.id}
                  onClick={() => toggleType(t.id as AlertCategory)}
                  className={cn(
                    'flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs transition-all',
                    active
                      ? 'bg-teal-50 dark:bg-teal-950/40 text-foreground'
                      : 'opacity-50 hover:opacity-80'
                  )}
                >
                  <span
                    className="grid h-5 w-5 place-items-center rounded-md text-[10px]"
                    style={{ background: t.color + '30', color: t.color }}
                  >
                    {t.icon}
                  </span>
                  <span className="flex-1 text-left">{t.label}</span>
                  <span className="rounded-full bg-white/70 px-1.5 py-0.5 text-[10px] font-semibold dark:bg-slate-800/70">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </Card>

        <Card className="p-4 border-amber-200/60 bg-amber-50/40 dark:border-amber-700/40 dark:bg-amber-950/20">
          <Button
            size="sm"
            className="w-full bg-gradient-to-r from-teal-600 to-amber-500 text-white"
            onClick={focusOnLatest}
          >
            <Crosshair className="mr-1 h-3.5 w-3.5" />
            Centrar última alerta
          </Button>
          <p className="mt-2 text-[11px] text-muted-foreground text-center">
            {visibleAlerts.length} marcadores en mapa
          </p>
          {/* Toggle: mostrar/ocultar alertas falsas */}
          <div className="mt-3 flex items-center justify-between rounded-lg border border-red-200/50 bg-red-50/40 px-3 py-2 dark:border-red-700/30 dark:bg-red-950/20">
            <div className="flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5 text-red-500" />
              <span className="text-[11px] font-medium text-foreground">Mostrar falsas</span>
            </div>
            <Switch checked={showFalse} onCheckedChange={setShowFalse} aria-label="Mostrar alertas falsas" />
          </div>
          {falseExcludedCount > 0 && !showFalse && (
            <p className="mt-1.5 text-center text-[10px] text-red-600 dark:text-red-400">
              <EyeOff className="inline h-3 w-3" /> {falseExcludedCount} alerta{falseExcludedCount === 1 ? '' : 's'} falsa{falseExcludedCount === 1 ? '' : 's'} oculta{falseExcludedCount === 1 ? '' : 's'}
            </p>
          )}
          {showFalse && falseExcludedCount > 0 && (
            <p className="mt-1.5 text-center text-[10px] text-amber-600 dark:text-amber-400">
              <Eye className="inline h-3 w-3" /> Mostrando {falseExcludedCount} falsa{falseExcludedCount === 1 ? '' : 's'} (atenuada{falseExcludedCount === 1 ? '' : 's'})
            </p>
          )}
          {/* Reality-check: comparar con fuentes reales de internet (CONAF/Bomberos/Carabineros) */}
          <Button
            size="sm"
            variant="outline"
            disabled={realityChecking}
            onClick={async () => {
              setRealityChecking(true);
              try {
                const res = await fetch('/api/alerts/reality-check?limit=15', { method: 'POST' });
                if (!res.ok) throw new Error('Error');
                const j = await res.json();
                toast.success('Verificación con fuentes reales completada', {
                  description: `${j.corroborated ?? 0} corroboradas · ${j.simulated ?? 0} simuladas de ${j.analyzed ?? 0} analizadas`,
                });
                // Recargar histórico para reflejar cambios
                window.location.reload();
              } catch (e: any) {
                toast.error('No se pudo verificar', { description: String(e?.message ?? e) });
              }
              setRealityChecking(false);
            }}
            className="mt-3 w-full border-teal-300 text-teal-700 hover:bg-teal-50 dark:border-teal-700 dark:text-teal-300"
          >
            {realityChecking ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : <Globe className="mr-1 h-3.5 w-3.5" />}
            {realityChecking ? 'Verificando...' : 'Verificar con fuentes reales'}
          </Button>
          <p className="mt-1 text-center text-[10px] text-muted-foreground">
            Compara con CONAF, Bomberos, Carabineros y SENAPRED
          </p>
          {/* Escanear fuentes reales de internet */}
          <Button
            size="sm"
            variant="outline"
            disabled={scanning}
            onClick={async () => {
              setScanning(true);
              try {
                const res = await fetch('/api/sources/scan', { method: 'GET' });
                if (!res.ok) throw new Error('Error');
                const j = await res.json();
                const realCount = j.realAlertsForValparaiso?.length ?? 0;
                toast.info('Escaneo de fuentes reales completado', {
                  description: realCount > 0
                    ? `${realCount} alerta(s) real(es) para Valparaíso`
                    : 'Sin alertas reales vigentes para Valparaíso',
                });
              } catch (e: any) {
                toast.error('No se pudo escanear', { description: String(e?.message ?? e) });
              }
              setScanning(false);
            }}
            className="mt-2 w-full border-cyan-300 text-cyan-700 hover:bg-cyan-50 dark:border-cyan-700 dark:text-cyan-300"
          >
            {scanning ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : <Radio className="mr-1 h-3.5 w-3.5" />}
            {scanning ? 'Escaneando...' : 'Escanear fuentes reales'}
          </Button>
          {/* Depurar: eliminar alertas no corroboradas por fuentes reales */}
          <Button
            size="sm"
            variant="outline"
            disabled={purging}
            onClick={async () => {
              setPurging(true);
              try {
                const res = await fetch('/api/alerts/purge-non-real', { method: 'POST' });
                if (!res.ok) throw new Error('Error');
                const j = await res.json();
                toast.success('Depuración completada', {
                  description: `${j.deleted?.total ?? 0} eliminadas · ${j.remaining ?? 0} restantes`,
                });
                window.location.reload();
              } catch (e: any) {
                toast.error('No se pudo depurar', { description: String(e?.message ?? e) });
              }
              setPurging(false);
            }}
            className="mt-2 w-full border-red-300 text-red-700 hover:bg-red-50 dark:border-red-700 dark:text-red-300"
          >
            {purging ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : <Trash2 className="mr-1 h-3.5 w-3.5" />}
            {purging ? 'Depurando...' : 'Eliminar alertas no reales'}
          </Button>
          <p className="mt-1 text-center text-[10px] text-muted-foreground">
            Borra falsas + no corroboradas por SENAPRED/CONAF/SHOA
          </p>

          {/* Validar con prensa regional — Mercurio Valparaíso + BioBioChile */}
          <Button
            size="sm"
            variant="outline"
            disabled={pressValidating}
            onClick={async () => {
              setPressValidating(true);
              try {
                const res = await fetch('/api/sources/scan-press', { method: 'POST' });
                if (!res.ok) throw new Error('Error');
                const j = await res.json();
                toast.success('Validación con prensa regional completada', {
                  description: `${j.totalNewsFound} noticias reales encontradas · ${j.totalSaved} guardadas`,
                });
                window.location.reload();
              } catch (e: any) {
                toast.error('No se pudo validar', { description: String(e?.message ?? e) });
              }
              setPressValidating(false);
            }}
            className="mt-2 w-full border-amber-400 text-amber-700 hover:bg-amber-50 dark:border-amber-600 dark:text-amber-300"
          >
            {pressValidating ? <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" /> : <Newspaper className="mr-1 h-3.5 w-3.5" />}
            {pressValidating ? 'Validando...' : 'Validar con prensa regional'}
          </Button>
          <p className="mt-1 text-center text-[10px] text-muted-foreground">
            Mercurio Valparaíso + BioBioChile — solo noticias de hoy
          </p>
        </Card>
      </div>

      {/* Mapa */}
      <div className="lg:col-span-2">
        <Card className="overflow-hidden border-teal-200/50 dark:border-teal-800/40 p-0">
          <div className="h-[calc(100vh-260px)] min-h-[420px] w-full">
            <MapView
              alerts={visibleAlerts}
              onSelect={(a) => setSelectedAlert(a)}
              flyTo={flyTo}
              mapRef={mapRef}
            />
          </div>
        </Card>
      </div>

      {/* Panel lateral derecho - alerta seleccionada + lista compacta */}
      <div className="lg:col-span-1 space-y-3">
        {selectedAlert ? (
          <AlertCard alert={selectedAlert} onClick={() => setSelectedAlert(null)} />
        ) : (
          <Card className="p-4 border-dashed border-teal-200/60 text-center">
            <MapPin className="mx-auto h-8 w-8 text-muted-foreground/40" />
            <p className="mt-2 text-xs text-muted-foreground">
              Haz clic en un marcador para ver detalles
            </p>
          </Card>
        )}

        <Card className="overflow-hidden border-teal-200/50 dark:border-teal-800/40">
          <div className="border-b border-teal-200/50 bg-gradient-to-r from-teal-50 to-amber-50 px-3 py-2 dark:border-teal-800/40 dark:from-teal-950/40 dark:to-amber-950/20">
            <p className="text-xs font-semibold text-foreground">Últimas alertas mapeadas</p>
          </div>
          <ScrollArea className="h-[300px]">
            <div className="space-y-1 p-1.5">
              {visibleAlerts.slice(0, 20).map((a, i) => {
                const color = typeColor(a.category);
                return (
                  <button
                    key={a.externalId + a.source + i}
                    onClick={() => {
                      setFlyTo([a.latitude, a.longitude]);
                      setSelectedAlert(a);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-teal-50 dark:hover:bg-teal-950/30"
                  >
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: color }} />
                    <span className="flex-1 truncate text-foreground">{a.title}</span>
                    <span className="text-[10px] text-muted-foreground">
                      {SEVERITY_META[a.severity as keyof typeof SEVERITY_META]?.label}
                    </span>
                  </button>
                );
              })}
              {visibleAlerts.length === 0 && (
                <p className="px-2 py-4 text-center text-xs text-muted-foreground">
                  Sin alertas para los tipos seleccionados
                </p>
              )}
            </div>
          </ScrollArea>
        </Card>
      </div>
    </div>
  );
}
