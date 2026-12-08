'use client';

import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import {
  Flame, Activity, ShieldCheck, TrendingUp, Filter,
} from 'lucide-react';

interface WidgetData {
  activosReales: number;
  totalRegistrados: number;
  porComuna: { comuna: string; count: number }[];
  porTipo: { tipo: string; count: number }[];
}

// Widget de Incidentes Activos Reales
// Muestra el contraste: de N registros totales, solo X están realmente
// activos hoy (mismo día + dentro del TTL crítico de 4 horas).
// Replica la lógica del CODEM-VDM con "Filtro Hoy Activo".
export function ActiveIncidentsWidget() {
  const [data, setData] = useState<WidgetData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      // Usar el endpoint de regional-filter que ya computa vigentes vs purgadas
      const r = await fetch('/api/alerts/regional-filter');
      if (r.ok) {
        const j = await r.json();
        const vigentes = j.vigentesList ?? [];
        // Agrupar por comuna
        const comunaMap: Record<string, number> = {};
        const tipoMap: Record<string, number> = {};
        for (const v of vigentes) {
          comunaMap[v.commune] = (comunaMap[v.commune] ?? 0) + 1;
          // Mapear source a tipo legible
          const tipo = mapTipo(v.source, v.title);
          tipoMap[tipo] = (tipoMap[tipo] ?? 0) + 1;
        }
        const porComuna = Object.entries(comunaMap)
          .map(([comuna, count]) => ({ comuna, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 5);
        const porTipo = Object.entries(tipoMap)
          .map(([tipo, count]) => ({ tipo, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 4);
        setData({
          activosReales: j.vigentes ?? 0,
          totalRegistrados: j.totalAnalizadas ?? 0,
          porComuna,
          porTipo,
        });
      }
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    const i = setInterval(load, 15000);
    return () => clearInterval(i);
  }, []);

  if (loading || !data) {
    return (
      <Card className="p-5 border-0 bg-gradient-to-br from-teal-600 to-teal-800 text-white shadow-lg animate-pulse">
        <div className="h-20" />
      </Card>
    );
  }

  const porcentaje = data.totalRegistrados > 0
    ? Math.round((data.activosReales / data.totalRegistrados) * 100)
    : 0;

  // Determinar icono según tipo dominante
  const tipoDom = data.porTipo[0]?.tipo ?? '';
  const Icon = tipoDom.includes('Incendio') || tipoDom.includes('Bomberos')
    ? Flame
    : tipoDom.includes('Rescate')
    ? Activity
    : ShieldCheck;

  return (
    <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-teal-600 via-teal-700 to-amber-600 p-5 text-white shadow-xl">
      {/* Glow decorativo */}
      <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-amber-400/20 blur-3xl" />
      <div className="absolute -left-4 -bottom-4 h-24 w-24 rounded-full bg-teal-300/20 blur-2xl" />

      <div className="relative flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/20 backdrop-blur">
              <Icon className="h-5 w-5 text-amber-200" />
            </span>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-teal-100/80">
                Incidentes Activos Reales
              </p>
              <p className="text-[10px] text-teal-100/60">Filtro Hoy + TTL 4h vigente</p>
            </div>
          </div>
        </div>
        <span className="rounded-full bg-amber-500/30 px-2 py-0.5 text-[10px] font-bold text-amber-100 backdrop-blur">
          {porcentaje}%
        </span>
      </div>

      {/* Número grande */}
      <div className="relative mt-3 flex items-baseline gap-2">
        <span className="text-5xl font-bold tabular-nums text-white">
          {data.activosReales}
        </span>
        <span className="text-sm text-teal-100/80">
          de {data.totalRegistrados} registrados
        </span>
      </div>

      {/* Barras de proporción */}
      <div className="relative mt-3">
        <div className="h-2 w-full overflow-hidden rounded-full bg-white/20">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-300 to-amber-500 transition-all duration-500"
            style={{ width: `${Math.max(porcentaje, 3)}%` }}
          />
        </div>
        <div className="mt-1 flex justify-between text-[10px] text-teal-100/60">
          <span>Activos hoy: {data.activosReales}</span>
          <span>Purgables: {data.totalRegistrados - data.activosReales}</span>
        </div>
      </div>

      {/* Top comunas con incidentes activos */}
      {data.porComuna.length > 0 && (
        <div className="relative mt-3 border-t border-white/15 pt-2">
          <p className="mb-1.5 text-[10px] font-medium uppercase tracking-wide text-teal-100/70">
            Comunas con incidentes vivos
          </p>
          <div className="flex flex-wrap gap-1">
            {data.porComuna.map((c) => (
              <span
                key={c.comuna}
                className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur"
              >
                {c.comuna}
                <span className="rounded-full bg-amber-400/40 px-1 text-[9px] font-bold">
                  {c.count}
                </span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="relative mt-3 flex items-center justify-between border-t border-white/15 pt-2 text-[10px] text-teal-100/60">
        <span className="inline-flex items-center gap-1">
          <TrendingUp className="h-3 w-3" />
          COEP Regional · CODEM-VDM
        </span>
        <span className="inline-flex items-center gap-1">
          <Filter className="h-3 w-3" />
          Filtro Hoy Activo
        </span>
      </div>
    </Card>
  );
}

function mapTipo(source: string, title: string): string {
  const t = title.toLowerCase();
  if (t.includes('incendio') || t.includes('foco de calor') || t.includes('fuego')) return 'Incendio';
  if (t.includes('marea') || t.includes('tsunami')) return 'Marea/Tsunami';
  if (t.includes('rescate') || t.includes('búsqueda')) return 'Rescate';
  if (t.includes('sismo')) return 'Sismo';
  if (t.includes('tránsito') || t.includes('corte') || t.includes('evacuación')) return 'Operativo';
  if (t.includes('gas') || t.includes('químico') || t.includes('fuga')) return 'Hazmat';
  return source === 'CBV2' ? 'Bomberos' : source === 'CARABINEROS' ? 'Carabineros' : 'Otro';
}
