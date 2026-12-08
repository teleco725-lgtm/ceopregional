'use client';

import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';
import { COMPLIANCE_CATALOG } from '@/lib/compliance-catalog';
import {
  Scale, ShieldCheck, FileText, Lock, Database, Globe, RefreshCw,
  CheckCircle2, AlertTriangle, Circle, Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ComplianceItem {
  id: string;
  law: string;
  article: string | null;
  title: string;
  description: string;
  status: string; // compliant | partial | pending | not_applicable
  evidence: string | null;
  reviewedAt: string | null;
}

const STATUS_META: Record<string, { label: string; tone: string; icon: typeof CheckCircle2 }> = {
  compliant: { label: 'Cumple', tone: 'bg-emerald-500/15 text-emerald-700 border-emerald-400/40 dark:text-emerald-300', icon: CheckCircle2 },
  partial: { label: 'Parcial', tone: 'bg-amber-500/15 text-amber-700 border-amber-400/40 dark:text-amber-300', icon: AlertTriangle },
  pending: { label: 'Pendiente', tone: 'bg-slate-500/15 text-slate-700 border-slate-400/40 dark:text-slate-300', icon: Circle },
  not_applicable: { label: 'N/A', tone: 'bg-zinc-500/15 text-zinc-700 border-zinc-400/40 dark:text-zinc-300', icon: Circle },
};

const LAW_ICON: Record<string, typeof Scale> = {
  'Ley 21.364': ShieldCheck,
  'Ley 19.628': Lock,
  'Ley 21.663': ShieldCheck,
  'Ley 18.046': Scale,
  'ISO 27001': Database,
  'Ley 21.097': Globe,
  'Decreto Supremo N°140': FileText,
  'Política Nacional de Seguridad Escolar': ShieldCheck,
  'Política SENAPRED - Ficha de Emergencia': FileText,
  'Plan Regional Valparaíso': Scale,
  'Resolución Exenta SEA': FileText,
};

export function ComplianceSection() {
  const [items, setItems] = useState<ComplianceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = async () => {
    try {
      const r = await fetch('/api/compliance');
      if (r.ok) {
        const j = await r.json();
        const dbItems = j.items ?? [];
        if (dbItems.length >= COMPLIANCE_CATALOG.length) {
          setItems(dbItems);
        } else {
          // Fallback: usar catálogo estático con estado pendiente para los que faltan
          const merged = COMPLIANCE_CATALOG.map(cat => {
            const dbItem = dbItems.find((d: any) => d.law === cat.law && d.title === cat.title);
            return dbItem ?? { ...cat, id: 'fallback-' + cat.law };
          });
          setItems(merged);
        }
      } else {
        // Sin conexión a BD: usar catálogo estático
        setItems(COMPLIANCE_CATALOG.map(c => ({ ...c, id: 'fallback-' + c.law })));
      }
    } catch {
      // Sin conexión: usar catálogo estático
      setItems(COMPLIANCE_CATALOG.map(c => ({ ...c, id: 'fallback-' + c.law })));
    }
    setLoading(false);
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, []);

  const updateStatus = async (id: string, status: string) => {
    setSavingId(id);
    try {
      const r = await fetch(`/api/compliance?id=${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, reviewedAt: new Date().toISOString() }),
      });
      if (r.ok) {
        toast.success('Cumplimiento actualizado');
        await load();
      } else {
        toast.error('No se pudo actualizar');
      }
    } catch {
      toast.error('Error de red');
    }
    setSavingId(null);
  };

  const grouped = groupByLaw(items);
  const counts = {
    compliant: items.filter((i) => i.status === 'compliant').length,
    partial: items.filter((i) => i.status === 'partial').length,
    pending: items.filter((i) => i.status === 'pending').length,
    na: items.filter((i) => i.status === 'not_applicable').length,
  };

  return (
    <div className="space-y-4">
      {/* Resumen */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <SummaryCard label="Cumplen" value={counts.compliant} tone="from-emerald-500 to-emerald-700" icon={CheckCircle2} />
        <SummaryCard label="Parcial" value={counts.partial} tone="from-amber-500 to-amber-700" icon={AlertTriangle} />
        <SummaryCard label="Pendiente" value={counts.pending} tone="from-slate-500 to-slate-700" icon={Circle} />
        <SummaryCard label="N/A" value={counts.na} tone="from-zinc-500 to-zinc-700" icon={Circle} />
      </div>

      <Card className="border-teal-200/50 dark:border-teal-800/40">
        <div className="flex items-center justify-between border-b border-teal-200/50 bg-gradient-to-r from-teal-50 to-amber-50 px-4 py-3 dark:border-teal-800/40 dark:from-teal-950/40 dark:to-amber-950/20">
          <div className="flex items-center gap-2">
            <Scale className="h-4 w-4 text-teal-600" />
            <h3 className="text-sm font-semibold text-foreground">Marco normativo y legal</h3>
            <Badge variant="outline" className="text-[10px]">{items.length} ítems</Badge>
          </div>
          <Button size="sm" variant="ghost" onClick={load} className="h-7 text-[11px]">
            <RefreshCw className="mr-1 h-3 w-3" /> Refrescar
          </Button>
        </div>

        <ScrollArea className="max-h-[calc(100vh-300px)]">
          {loading ? (
            <div className="p-8 text-center">
              <Loader2 className="mx-auto h-6 w-6 animate-spin text-muted-foreground" />
              <p className="mt-2 text-sm text-muted-foreground">Cargando cumplimiento…</p>
            </div>
          ) : (
            <div className="divide-y divide-teal-100/60 dark:divide-teal-800/30">
              {Object.entries(grouped).map(([law, list]) => {
                const LawIcon = LAW_ICON[law] ?? Scale;
                return (
                  <div key={law} className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="grid h-7 w-7 place-items-center rounded-lg bg-teal-500/15 text-teal-700 dark:text-teal-300">
                        <LawIcon className="h-4 w-4" />
                      </span>
                      <p className="text-sm font-bold text-foreground">{law}</p>
                      <Badge variant="outline" className="text-[10px] ml-auto">{list.length}</Badge>
                    </div>
                    <div className="space-y-2">
                      {list.map((item) => {
                        const meta = STATUS_META[item.status] ?? STATUS_META.pending;
                        const StatusIcon = meta.icon;
                        return (
                          <div
                            key={item.id}
                            className="rounded-xl border border-teal-100/60 bg-white/60 p-3 dark:border-teal-800/30 dark:bg-slate-900/30"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-foreground">{item.title}</p>
                                {item.article && (
                                  <p className="text-[11px] text-muted-foreground">{item.article}</p>
                                )}
                                <p className="mt-1 text-xs text-muted-foreground line-clamp-3">{item.description}</p>
                                {item.reviewedAt && (
                                  <p className="mt-1 text-[10px] text-muted-foreground">
                                    Revisado: {new Date(item.reviewedAt).toLocaleDateString('es-CL')}
                                  </p>
                                )}
                              </div>
                              <Badge variant="outline" className={cn('text-[10px] h-6 shrink-0', meta.tone)}>
                                <StatusIcon className="mr-1 h-3 w-3" />
                                {meta.label}
                              </Badge>
                            </div>

                            {/* Acciones rápidas */}
                            <div className="mt-2 flex flex-wrap gap-1">
                              {Object.entries(STATUS_META).map(([key, m]) => (
                                <button
                                  key={key}
                                  disabled={savingId === item.id}
                                  onClick={() => updateStatus(item.id, key)}
                                  className={cn(
                                    'rounded-md px-2 py-0.5 text-[10px] font-medium border transition-all disabled:opacity-50',
                                    item.status === key
                                      ? 'bg-teal-600 text-white border-teal-700'
                                      : 'bg-white text-foreground border-teal-200 hover:bg-teal-50 dark:bg-slate-900/50 dark:border-teal-800/50'
                                  )}
                                >
                                  {m.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </Card>

      <Card className="p-4 border-amber-200/60 bg-amber-50/40 dark:border-amber-700/40 dark:bg-amber-950/20">
        <div className="flex items-start gap-3">
          <Lock className="mt-0.5 h-5 w-5 text-amber-600 shrink-0" />
          <div className="text-xs">
            <p className="font-semibold text-foreground">Resguardo de datos personales</p>
            <p className="mt-1 text-muted-foreground">
              Los datos de víctimas y damnificados en fichas de registro de operativo se rigen por la <strong>Ley 19.628</strong>.
              Solo personal autorizado del COEP puede acceder; los registros se anonimizan para reportes públicos.
              El sistema cumple con el <strong>Marco Nacional de Ciberseguridad (Ley 21.663)</strong> al ser
              considerado un servicio de importancia vital para emergencias.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}

function groupByLaw(items: ComplianceItem[]): Record<string, ComplianceItem[]> {
  const out: Record<string, ComplianceItem[]> = {};
  for (const it of items) {
    if (!out[it.law]) out[it.law] = [];
    out[it.law].push(it);
  }
  // Ordenar por nombre de ley
  const sortedKeys = Object.keys(out).sort();
  const sorted: Record<string, ComplianceItem[]> = {};
  for (const k of sortedKeys) sorted[k] = out[k];
  return sorted;
}

function SummaryCard({
  label, value, tone, icon: Icon,
}: { label: string; value: number; tone: string; icon: typeof CheckCircle2 }) {
  return (
    <Card className={cn('relative overflow-hidden border-0 bg-gradient-to-br p-4 text-white shadow-lg', tone)}>
      <div className="absolute -right-3 -top-3 h-16 w-16 rounded-full bg-white/15 blur-2xl" />
      <div className="relative flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-wide text-white/80">{label}</p>
          <p className="text-2xl font-bold tabular-nums">{value}</p>
        </div>
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-white/20 backdrop-blur">
          <Icon className="h-4 w-4" />
        </span>
      </div>
    </Card>
  );
}
