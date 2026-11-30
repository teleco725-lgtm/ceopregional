'use client';

import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { SOURCE_META } from '@/lib/alert-types';
import {
  Filter, Trash2, MapPin, AlertTriangle, CheckCircle2, XCircle,
  Clock, Building2, RefreshCw, Loader2,
} from 'lucide-react';

interface FilterEntry {
  id: string;
  source: string;
  commune: string;
  province: string;
  title: string;
  createdAt: string;
  vigente: boolean;
  motivo: string;
  edadHoras: number;
  esDeHoy: boolean;
}

interface FilterData {
  fechaFiltro: string;
  totalAnalizadas: number;
  vigentes: number;
  purgadas: number;
  comunasConIncidentes: number;
  provinciasConIncidentes: string[];
  vigentesList: FilterEntry[];
  purgadasList: FilterEntry[];
  criteria: { operational: string; bulletins: string; rule: string };
}

const SOURCE_BADGE: Record<string, string> = {
  SENAPRED: 'bg-amber-500',
  CONAF_COGRID: 'bg-emerald-600',
  SHOA: 'bg-purple-500',
  GUARDIAMARINA: 'bg-teal-600',
  CBV2: 'bg-red-600',
  CARABINEROS: 'bg-green-600',
  RADIOS: 'bg-violet-500',
  MUNI_DEMES: 'bg-orange-500',
};

export function RegionalFilterConsole() {
  const [data, setData] = useState<FilterData | null>(null);
  const [loading, setLoading] = useState(true);
  const [purging, setPurging] = useState(false);
  const [selectedProvince, setSelectedProvince] = useState<string | null>(null);

  const load = async () => {
    try {
      const r = await fetch('/api/alerts/regional-filter');
      if (r.ok) setData(await r.json());
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    const i = setInterval(load, 20000);
    return () => clearInterval(i);
  }, []);

  const doPurge = async () => {
    setPurging(true);
    try {
      const r = await fetch('/api/alerts/purge-non-real', { method: 'POST' });
      if (r.ok) {
        const j = await r.json();
        await load();
      }
    } catch {}
    setPurging(false);
  };

  const provincias = data?.provinciasConIncidentes ?? [];
  const filteredVigentes = selectedProvince
    ? (data?.vigentesList ?? []).filter((v) => v.province === selectedProvince)
    : (data?.vigentesList ?? []);

  if (loading || !data) {
    return (
      <Card className="p-4 border-teal-200/50 dark:border-teal-800/40">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-teal-600" />
          Analizando filtraje temporal regional...
        </div>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden border-teal-200/50 dark:border-teal-800/40">
      {/* Header */}
      <div className="border-b border-teal-200/50 bg-gradient-to-r from-teal-50 to-amber-50 px-4 py-3 dark:border-teal-800/40 dark:from-teal-950/40 dark:to-amber-950/20">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-1.5">
              <Filter className="h-4 w-4 text-teal-600" />
              Consola de Filtraje Regional
            </h3>
            <p className="text-[11px] text-muted-foreground">
              TTL: 4h operacionales · 12h boletines · {new Date(data.fechaFiltro).toLocaleString('es-CL', { timeZone: 'America/Santiago' })}
            </p>
          </div>
          <div className="flex gap-1.5">
            <Button size="sm" variant="ghost" onClick={load} className="h-7 text-[11px]">
              <RefreshCw className="mr-1 h-3 w-3" /> Refrescar
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={doPurge}
              disabled={purging}
              className="h-7 text-[11px] border-red-300 text-red-700 hover:bg-red-50 dark:border-red-700 dark:text-red-300"
            >
              {purging ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <Trash2 className="mr-1 h-3 w-3" />}
              {purging ? 'Purgando...' : 'Purgar no vigentes'}
            </Button>
          </div>
        </div>
      </div>

      {/* Métricas regionales */}
      <div className="grid grid-cols-3 gap-2 p-3 border-b border-teal-100/60 dark:border-teal-800/30">
        <Metric label="Pines activos" value={data.vigentes} color="text-teal-600" />
        <Metric label="Purgadas (TTL)" value={data.purgadas} color="text-red-600" />
        <Metric label="Comunas con incidentes" value={data.comunasConIncidentes} color="text-amber-600" />
      </div>

      {/* Filtro por provincia */}
      {provincias.length > 0 && (
        <div className="flex flex-wrap gap-1 px-3 py-2 border-b border-teal-100/60 dark:border-teal-800/30">
          <button
            onClick={() => setSelectedProvince(null)}
            className={cn(
              'rounded-full px-2 py-0.5 text-[10px] font-medium border transition-all',
              !selectedProvince ? 'bg-teal-600 text-white border-teal-700' : 'bg-white dark:bg-slate-900 border-teal-200 dark:border-teal-800'
            )}
          >
            Todas
          </button>
          {provincias.map((p) => (
            <button
              key={p}
              onClick={() => setSelectedProvince(p === selectedProvince ? null : p)}
              className={cn(
                'rounded-full px-2 py-0.5 text-[10px] font-medium border transition-all',
                selectedProvince === p ? 'bg-teal-600 text-white border-teal-700' : 'bg-white dark:bg-slate-900 border-teal-200 dark:border-teal-800'
              )}
            >
              {p}
            </button>
          ))}
        </div>
      )}

      {/* Log de filtraje: vigentes (izquierda) */}
      <div className="grid lg:grid-cols-2">
        <div className="border-r border-teal-100/60 dark:border-teal-800/30">
          <div className="px-3 py-2 bg-emerald-50/40 dark:bg-emerald-950/20">
            <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Vigentes ({filteredVigentes.length})
            </p>
          </div>
          <ScrollArea className="max-h-[400px]">
            <div className="divide-y divide-teal-100/40 dark:divide-teal-800/20">
              {filteredVigentes.length === 0 ? (
                <p className="px-3 py-6 text-center text-xs text-muted-foreground">
                  Sin incidentes vigentes {selectedProvince ? `en ${selectedProvince}` : ''}
                </p>
              ) : (
                filteredVigentes.map((v) => {
                  const badge = SOURCE_BADGE[v.source] ?? 'bg-slate-500';
                  const srcLabel = SOURCE_META[v.source as keyof typeof SOURCE_META]?.label ?? v.source;
                  return (
                    <div key={v.id} className="px-3 py-2 border-l-4 border-emerald-500 bg-emerald-50/20 dark:bg-emerald-950/10">
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className={cn('rounded px-1.5 py-0.5 text-[9px] font-bold text-white', badge)}>
                          {v.source}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          <Building2 className="inline h-2.5 w-2.5" /> {v.province}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          <MapPin className="inline h-2.5 w-2.5" /> {v.commune}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-foreground line-clamp-1">{v.title}</p>
                      <p className="text-[10px] text-emerald-700 dark:text-emerald-300 mt-0.5">
                        ✓ {v.esDeHoy ? 'De hoy' : 'Histórica'} · {v.edadHoras}h · vigente
                      </p>
                    </div>
                  );
                })
              )}
            </div>
          </ScrollArea>
        </div>

        {/* Purgadas (derecha) */}
        <div>
          <div className="px-3 py-2 bg-red-50/40 dark:bg-red-950/20">
            <p className="text-xs font-semibold text-red-700 dark:text-red-300 flex items-center gap-1">
              <XCircle className="h-3.5 w-3.5" />
              Purgadas ({data.purgadas})
            </p>
          </div>
          <ScrollArea className="max-h-[400px]">
            <div className="divide-y divide-teal-100/40 dark:divide-teal-800/20">
              {data.purgadasList.length === 0 ? (
                <p className="px-3 py-6 text-center text-xs text-muted-foreground">
                  Nada que purgar — todo vigente
                </p>
              ) : (
                data.purgadasList.map((p) => {
                  const badge = SOURCE_BADGE[p.source] ?? 'bg-slate-500';
                  return (
                    <div key={p.id} className="px-3 py-2 border-l-4 border-red-400 bg-red-50/10 opacity-70">
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className={cn('rounded px-1.5 py-0.5 text-[9px] font-bold text-white', badge)}>
                          {p.source}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          <MapPin className="inline h-2.5 w-2.5" /> {p.commune}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          <Clock className="inline h-2.5 w-2.5" /> {p.edadHoras}h
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-1">{p.title}</p>
                      <p className="text-[10px] text-red-600 dark:text-red-400 mt-0.5">{p.motivo}</p>
                    </div>
                  );
                })
              )}
            </div>
          </ScrollArea>
        </div>
      </div>

      {/* Criterio */}
      <div className="px-3 py-2 border-t border-teal-100/60 dark:border-teal-800/30 bg-teal-50/30 dark:bg-teal-950/10">
        <p className="text-[10px] text-muted-foreground">
          <AlertTriangle className="inline h-3 w-3 text-amber-600" /> {data.criteria.rule}
        </p>
      </div>
    </Card>
  );
}

function Metric({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="text-center">
      <p className={cn('text-2xl font-bold tabular-nums', color)}>{value}</p>
      <p className="text-[10px] text-muted-foreground mt-0.5">{label}</p>
    </div>
  );
}
