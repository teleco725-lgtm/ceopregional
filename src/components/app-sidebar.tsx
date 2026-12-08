'use client';

import { ShieldCheck, LayoutDashboard, Map as MapIcon, BellRing, FileText, Scale, Youtube } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAlerts } from '@/components/alert-context';
import { SOURCE_META } from '@/lib/alert-types';
import type { SectionKey } from '@/components/app-shell';

const NAV_ITEMS: Array<{ key: SectionKey; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { key: 'panel', label: 'Panel principal', icon: LayoutDashboard },
  { key: 'mapa', label: 'Mapa georreferencial', icon: MapIcon },
  { key: 'alertas', label: 'Alertas en vivo', icon: BellRing },
  { key: 'fib', label: 'Fichas de Registro de Operativo', icon: FileText },
  { key: 'cumplimiento', label: 'Cumplimiento legal', icon: Scale },
  { key: 'ojo-aguila', label: 'Ojo de Águila', icon: Youtube },
];

export function AppSidebar({
  section,
  onSection,
}: {
  section: SectionKey;
  onSection: (s: SectionKey) => void;
}) {
  const { sources, connected } = useAlerts();
  const activeSources = sources.filter((s) => s.enabled).length;
  const totalSources = sources.length || 7;

  return (
    <nav className="flex h-full flex-col bg-vina-sidebar text-vina-sidebar-foreground">
      {/* Header del sidebar */}
      <div className="px-5 py-5 border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-white/15 backdrop-blur overflow-hidden">
            <img src="/favicon.svg" alt="COEP Regional" className="h-8 w-8" />
          </div>
          <div>
            <p className="text-sm font-bold leading-tight">COEP Regional</p>
            <p className="text-[11px] text-teal-100/80 leading-tight">
              Centro de Operaciones de Emergencias
            </p>
          </div>
        </div>
      </div>

      {/* Navegación */}
      <div className="flex-1 px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = section === item.key;
          return (
            <button
              key={item.key}
              onClick={() => onSection(item.key)}
              className={cn(
                'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
                active
                  ? 'bg-amber-400 text-amber-950 shadow-lg shadow-amber-500/20'
                  : 'text-teal-50/90 hover:bg-white/10 hover:text-white'
              )}
              aria-current={active ? 'page' : undefined}
            >
              <Icon className={cn('h-4 w-4 shrink-0', active && 'text-amber-950')} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Estado del sistema */}
      <div className="px-3 pb-4 space-y-2">
        <div className="rounded-xl bg-white/10 p-3 text-[11px] backdrop-blur">
          <div className="flex items-center justify-between mb-2">
            <span className="text-teal-100/70 uppercase tracking-wide">Sistema</span>
            <span className={cn(
              'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold',
              connected ? 'bg-emerald-400/20 text-emerald-100' : 'bg-red-500/20 text-red-100'
            )}>
              <span className={cn('h-1.5 w-1.5 rounded-full', connected ? 'bg-emerald-300 animate-pulse' : 'bg-red-400')} />
              {connected ? 'Conectado' : 'Polling 20s'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-teal-100/70">Fuentes activas</span>
            <span className="font-semibold text-white">
              {activeSources}/{totalSources}
            </span>
          </div>
        </div>
        <p className="px-2 text-[10px] text-teal-200/60">
          Región de Valparaíso · 13 comunas monitoreadas
        </p>
      </div>
    </nav>
  );
}

export { SOURCE_META };
