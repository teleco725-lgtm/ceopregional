'use client';

import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  AlertTriangle, BellRing, FileText, Flame, Waves, Activity, TrendingUp,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface Stats {
  total: number;
  activeLast24h: number;
  highSeverity: number;
  fichasCount: number;
  fichasAbiertas: number;
  lastAlertAt: string | null;
  bySeverity: { severity: string; count: number }[];
}

export function StatsCards() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const r = await fetch('/api/stats');
        if (r.ok) {
          const j = await r.json();
          if (active) setStats(j);
        }
      } catch {}
      if (active) setLoading(false);
    };
    load();
    const i = setInterval(load, 15000);
    return () => { active = false; clearInterval(i); };
  }, []);

  if (loading || !stats) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
    );
  }

  const cards = [
    {
      label: 'Alertas totales',
      value: stats.total,
      hint: stats.lastAlertAt ? `Última: ${timeAgo(stats.lastAlertAt)}` : 'Sin eventos',
      icon: BellRing,
      gradient: 'from-teal-500 to-teal-700',
    },
    {
      label: 'Activas 24h',
      value: stats.activeLast24h,
      hint: 'En curso o sin cerrar',
      icon: Activity,
      gradient: 'from-amber-500 to-orange-600',
    },
    {
      label: 'Alta severidad',
      value: stats.highSeverity,
      hint: 'Emergencia / Catástrofe',
      icon: AlertTriangle,
      gradient: 'from-red-500 to-rose-700',
    },
    {
      label: 'Fichas Operativo',
      value: stats.fichasCount,
      hint: `${stats.fichasAbiertas} abiertas`,
      icon: FileText,
      gradient: 'from-emerald-500 to-teal-700',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((c, i) => {
        const Icon = c.icon;
        return (
          <Card
            key={i}
            className={cn(
              'relative overflow-hidden border-0 bg-gradient-to-br p-5 shadow-lg text-white min-w-0',
              c.gradient
            )}
          >
            <div className="absolute -right-4 -top-4 h-20 w-20 rounded-full bg-white/15 blur-2xl" />
            <div className="relative flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium uppercase tracking-wide text-white/80 whitespace-normal leading-tight">
                  {c.label}
                </p>
                <p className="mt-2 text-4xl font-bold tabular-nums">{c.value}</p>
                <p className="mt-1 text-[11px] text-white/70 whitespace-normal leading-tight">{c.hint}</p>
              </div>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/20 backdrop-blur">
                <Icon className="h-5 w-5" />
              </span>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

function timeAgo(iso: string): string {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return `hace ${Math.floor(diff)}s`;
  if (diff < 3600) return `hace ${Math.floor(diff / 60)}min`;
  if (diff < 86400) return `hace ${Math.floor(diff / 3600)}h`;
  return new Date(iso).toLocaleDateString('es-CL');
}

// Componentes adicionales para evitar dependencias circulares
export function TideMiniBadge({ level }: { level: 'ALTA' | 'MEDIA' | 'BAJA' }) {
  return (
    <span className={cn(
      'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold',
      level === 'ALTA' ? 'bg-cyan-600 text-white' :
      level === 'MEDIA' ? 'bg-cyan-400 text-cyan-950' :
      'bg-cyan-200 text-cyan-900',
    )}>
      <Waves className="h-3 w-3" />
      Marea {level.toLowerCase()}
    </span>
  );
}
