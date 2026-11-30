'use client';

import { useEffect, useMemo, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAlerts } from '@/components/alert-context';
import { AlertCard } from '@/components/alert-card';
import { SOURCE_META, SEVERITY_META, CATEGORY_LABELS, DISASTER_TYPES, VERIFICATION_META } from '@/lib/alert-types';
import type { AlertSourceKey, AlertCategory, AlertSeverity, VerificationStatus } from '@/lib/alert-types';
import { Filter, X, Search, Radio, Waves, BadgeCheck, BadgeAlert, BadgeX } from 'lucide-react';
import { cn } from '@/lib/utils';

const SEVERITY_OPTIONS: AlertSeverity[] = ['INFO', 'AVISO', 'ALERTA', 'EMERGENCIA', 'CATASTROFE'];

export function AlertsSection() {
  const { alerts, liveAlerts, addHistoricalAlerts, connected } = useAlerts();
  const [loadedHistory, setLoadedHistory] = useState(false);
  const [q, setQ] = useState('');
  const [source, setSource] = useState<string>('all');
  const [category, setCategory] = useState<string>('all');
  const [severity, setSeverity] = useState<string>('all');
  const [tide, setTide] = useState<string>('all');
  const [verification, setVerification] = useState<string>('all');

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

  const filtered = useMemo(() => {
    return alerts.filter((a) => {
      if (source !== 'all' && a.source !== source) return false;
      if (category !== 'all' && a.category !== category) return false;
      if (severity !== 'all' && a.severity !== severity) return false;
      if (tide !== 'all' && a.tideLevel !== tide) return false;
      if (verification !== 'all' && (a.verificationStatus ?? 'unverified') !== verification) return false;
      if (q) {
        const s = q.toLowerCase();
        if (
          !a.title.toLowerCase().includes(s) &&
          !a.description.toLowerCase().includes(s) &&
          !(a.sector ?? '').toLowerCase().includes(s)
        )
          return false;
      }
      return true;
    });
  }, [alerts, source, category, severity, tide, verification, q]);

  const liveKeys = new Set(liveAlerts.map((a) => a.externalId + '|' + a.source));
  const hasFilters = source !== 'all' || category !== 'all' || severity !== 'all' || tide !== 'all' || verification !== 'all' || q !== '';

  const clearFilters = () => {
    setQ(''); setSource('all'); setCategory('all'); setSeverity('all'); setTide('all'); setVerification('all');
  };

  return (
    <div className="space-y-4">
      {/* Barra de filtros */}
      <Card className="p-3 border-teal-200/50 dark:border-teal-800/40">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-sm font-medium text-foreground">
            <Filter className="h-4 w-4 text-teal-600" />
            Filtros
          </div>

          <div className="relative flex-1 min-w-40">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Buscar título, sector, descripción..."
              className="pl-8 h-9 bg-white/70 dark:bg-slate-900/50"
            />
          </div>

          <Select value={source} onValueChange={setSource}>
            <SelectTrigger className="w-44 h-9 bg-white/70 dark:bg-slate-900/50"><SelectValue placeholder="Fuente" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas las fuentes</SelectItem>
              {Object.keys(SOURCE_META).map((k) => (
                <SelectItem key={k} value={k}>{SOURCE_META[k as AlertSourceKey].label}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger className="w-44 h-9 bg-white/70 dark:bg-slate-900/50"><SelectValue placeholder="Categoría" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas las categorías</SelectItem>
              {Object.keys(CATEGORY_LABELS).map((k) => (
                <SelectItem key={k} value={k}>{CATEGORY_LABELS[k as AlertCategory]}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={severity} onValueChange={setSeverity}>
            <SelectTrigger className="w-36 h-9 bg-white/70 dark:bg-slate-900/50"><SelectValue placeholder="Severidad" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toda severidad</SelectItem>
              {SEVERITY_OPTIONS.map((k) => (
                <SelectItem key={k} value={k}>{SEVERITY_META[k].label}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={tide} onValueChange={setTide}>
            <SelectTrigger className="w-36 h-9 bg-white/70 dark:bg-slate-900/50"><SelectValue placeholder="Marea" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Marea (cualquiera)</SelectItem>
              <SelectItem value="ALTA">Marea alta</SelectItem>
              <SelectItem value="MEDIA">Marea media</SelectItem>
              <SelectItem value="BAJA">Marea baja</SelectItem>
            </SelectContent>
          </Select>

          <Select value={verification} onValueChange={setVerification}>
            <SelectTrigger className="w-40 h-9 bg-white/70 dark:bg-slate-900/50"><SelectValue placeholder="Verificación" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toda verificación</SelectItem>
              <SelectItem value="verified">✓ Verificadas</SelectItem>
              <SelectItem value="unverified">⚠ Sin verificar</SelectItem>
              <SelectItem value="false">✕ Falsas</SelectItem>
            </SelectContent>
          </Select>

          {hasFilters && (
            <Button size="sm" variant="ghost" onClick={clearFilters} className="h-9">
              <X className="h-3.5 w-3.5" /> Limpiar
            </Button>
          )}

          <div className="ml-auto flex items-center gap-2">
            <Badge variant="outline" className="bg-white dark:bg-slate-900">
              {filtered.length} resultado{filtered.length === 1 ? '' : 's'}
            </Badge>
            {connected && (
              <Badge className="bg-emerald-500/15 text-emerald-700 border border-emerald-400/40 dark:text-emerald-300">
                <Radio className="h-3 w-3 mr-1" /> EN VIVO
              </Badge>
            )}
          </div>
        </div>
      </Card>

      {/* Leyenda de tipos de catástrofe */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted-foreground">Tipos de catástrofe:</span>
        {DISASTER_TYPES.map((t) => (
          <span
            key={t.id}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/60 px-2 py-0.5 text-[11px] dark:bg-slate-800/60"
          >
            <span className="h-2 w-2 rounded-full" style={{ background: t.color }} />
            {t.label}
          </span>
        ))}
      </div>

      {/* Lista de alertas */}
      <Card className="border-teal-200/50 dark:border-teal-800/40">
        <ScrollArea className="h-[calc(100vh-340px)] min-h-[400px]">
          <div className="grid gap-2 p-3 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.length === 0 ? (
              <div className="col-span-full py-16 text-center">
                <Waves className="mx-auto h-10 w-10 text-muted-foreground/40" />
                <p className="mt-2 text-sm text-muted-foreground">
                  No hay alertas que coincidan con los filtros
                </p>
              </div>
            ) : (
              filtered.map((a, i) => (
                <AlertCard
                  key={a.externalId + a.source + i}
                  alert={a}
                  compact
                  onClick={() => {/* podría abrir detalle */}}
                />
              ))
            )}
          </div>
        </ScrollArea>
      </Card>

      {/* Aviso de alertas en vivo recientes */}
      {liveAlerts.length > 0 && (
        <div className="text-center">
          <p className="text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              {liveAlerts.length} alerta{liveAlerts.length === 1 ? '' : 's'} nueva{liveAlerts.length === 1 ? '' : 's'} recibida{liveAlerts.length === 1 ? '' : 's'} en esta sesión
            </span>
          </p>
        </div>
      )}
    </div>
  );
}
