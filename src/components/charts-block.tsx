'use client';

import { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  PieChart, Pie, Cell, Legend, RadialBarChart, RadialBar,
} from 'recharts';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { SOURCE_META, SEVERITY_META } from '@/lib/alert-types';
import type { AlertSourceKey, AlertSeverity } from '@/lib/alert-types';

interface Stats {
  bySource: { source: string; count: number }[];
  bySeverity: { severity: string; count: number }[];
  byCategory: { category: string; count: number }[];
  byTide: { tideLevel: string; count: number }[];
}

const SEVERITY_COLOR: Record<string, string> = {
  INFO: '#0ea5e9',
  AVISO: '#facc15',
  ALERTA: '#f59e0b',
  EMERGENCIA: '#f97316',
  CATASTROFE: '#dc2626',
};

const TIDE_COLOR: Record<string, string> = {
  ALTA: '#f59e0b',  // amber-500 (municipal - sol, señala riesgo)
  MEDIA: '#14b8a6', // teal-500 (municipal - mar en calma)
  BAJA: '#67e8f9',  // cyan-300 (nivel bajo)
};

export function ChartsBlock() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const r = await fetch('/api/stats');
        if (r.ok && active) setStats((await r.json()));
      } catch {}
      if (active) setLoading(false);
    };
    load();
    const i = setInterval(load, 20000);
    return () => { active = false; clearInterval(i); };
  }, []);

  if (loading || !stats) {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-72 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }

  const sourceData = stats.bySource.map((s) => ({
    name: SOURCE_META[s.source as AlertSourceKey]?.label ?? s.source,
    corto: (SOURCE_META[s.source as AlertSourceKey]?.label ?? s.source).split(' ')[0],
    count: s.count,
  })).sort((a, b) => b.count - a.count);

  const severityData = stats.bySeverity.map((s) => ({
    name: SEVERITY_META[s.severity as AlertSeverity]?.label ?? s.severity,
    value: s.count,
    color: SEVERITY_COLOR[s.severity] ?? '#94a3b8',
  }));

  const tideData = stats.byTide.map((t) => ({
    name: `Marea ${t.tideLevel?.toLowerCase()}`,
    value: t.count,
    color: TIDE_COLOR[t.tideLevel ?? ''] ?? '#94a3b8',
  }));

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card className="p-4 border-teal-200/50 dark:border-teal-800/40">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-foreground">Alertas por fuente</h3>
            <p className="text-xs text-muted-foreground">Distribución por sistema emisor</p>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={sourceData} margin={{ top: 8, right: 8, bottom: 8, left: -20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(13,148,136,0.12)" vertical={false} />
            <XAxis dataKey="corto" tick={{ fontSize: 11 }} stroke="#6b7280" angle={-20} textAnchor="end" height={48} />
            <YAxis tick={{ fontSize: 11 }} stroke="#6b7280" allowDecimals={false} />
            <Tooltip
              contentStyle={{
                borderRadius: 12, border: '1px solid #d4e4e0',
                background: 'rgba(255,255,255,0.95)',
                fontSize: 12,
              }}
              formatter={(v: number) => [`${v} alertas`, '']}
              labelFormatter={(l) => sourceData.find((d) => d.corto === l)?.name ?? l}
            />
            <Bar dataKey="count" radius={[6, 6, 0, 0]}>
              {sourceData.map((_, i) => (
                <Cell key={i} fill={`hsl(${172 + i * 14}, 65%, 45%)`} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Card>

      <Card className="p-4 border-teal-200/50 dark:border-teal-800/40">
        <div className="mb-3">
          <h3 className="text-sm font-semibold text-foreground">Severidad y mareas</h3>
          <p className="text-xs text-muted-foreground">Distribución de alertas por nivel</p>
        </div>
        <div className="flex items-center gap-2">
          <ResponsiveContainer width="55%" height={220}>
            <PieChart>
              <Pie
                data={severityData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={48}
                outerRadius={88}
                paddingAngle={3}
              >
                {severityData.map((d, i) => (
                  <Cell key={i} fill={d.color} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{ borderRadius: 12, border: '1px solid #d4e4e0', fontSize: 12 }}
                formatter={(v: number, n: string) => [`${v} alertas`, n]}
              />
              <Legend
                verticalAlign="bottom"
                height={28}
                iconType="circle"
                wrapperStyle={{ fontSize: 11 }}
              />
            </PieChart>
          </ResponsiveContainer>

          <div className="flex-1">
            <p className="mb-2 text-xs font-medium text-muted-foreground">Mareas SHOA</p>
            {tideData.length === 0 ? (
              <p className="text-xs text-muted-foreground">Sin datos</p>
            ) : (
              <>
                <ResponsiveContainer width="100%" height={180}>
                  <RadialBarChart
                    innerRadius="30%"
                    outerRadius="100%"
                    data={tideData}
                    startAngle={90}
                    endAngle={-270}
                  >
                    <RadialBar dataKey="value" background={{ fill: 'rgba(13,148,136,0.08)' }}>
                      {tideData.map((d, i) => (
                        <Cell key={i} fill={d.color} />
                      ))}
                    </RadialBar>
                    <Tooltip
                      contentStyle={{ borderRadius: 12, border: '1px solid #d4e4e0', fontSize: 12 }}
                      formatter={(v: number, n: string) => [`${v} alertas`, n]}
                    />
                  </RadialBarChart>
                </ResponsiveContainer>
                {/* Leyenda personalizada BELOW del gráfico, colores profesionales legibles */}
                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  {tideData.map((t) => (
                    <div
                      key={t.name}
                      className="flex items-center gap-1.5 rounded-lg px-2 py-1.5"
                      style={{ background: t.color + '18' }}
                    >
                      <span
                        className="h-3 w-3 shrink-0 rounded-full ring-2 ring-white dark:ring-slate-900"
                        style={{ background: t.color }}
                      />
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold leading-tight" style={{ color: t.color }}>
                          {t.name}
                        </p>
                        <p className="text-[10px] text-muted-foreground leading-tight">{t.value} alertas</p>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
