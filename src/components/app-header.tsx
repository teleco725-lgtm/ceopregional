'use client';

import { useTheme } from 'next-themes';
import { Moon, Sun, Activity, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useAlerts } from '@/components/alert-context';
import { MobileMenuButton } from '@/components/app-shell';
import { NotificationsBell } from '@/components/notifications-panel';
import { ExportMenu } from '@/components/export-menu';
import { useEffect, useState } from 'react';
import type { SectionKey } from '@/components/app-shell';

const SECTION_TITLES: Record<SectionKey, { title: string; subtitle: string }> = {
  panel: {
    title: 'Panel principal',
    subtitle: 'Monitoreo multi-fuente en tiempo real',
  },
  mapa: {
    title: 'Mapa georreferencial de catástrofes',
    subtitle: 'Marcadores por tipo de evento — Región de Valparaíso',
  },
  alertas: {
    title: 'Alertas en vivo',
    subtitle: 'Feed en tiempo real con filtros por fuente y severidad',
  },
  fib: {
    title: 'Fichas de Registro de Operativo',
    subtitle: 'Registro de operativos de emergencia',
  },
  cumplimiento: {
    title: 'Cumplimiento legal',
    subtitle: 'SENAPRED · Protección de datos · Ciberseguridad',
  },
  'ojo-aguila': {
    title: 'Ojo de Águila',
    subtitle: 'Transmisión en vivo — Proyecto Ojos de Águila Chile',
  },
};

export function AppHeader({
  section,
  onMenu,
  onGoTo,
}: {
  section: SectionKey;
  onMenu: () => void;
  onGoTo: (s: SectionKey) => void;
}) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const { connected, lastEventAt } = useAlerts();

  useEffect(() => {
    // Patrón estándar de hidratación cliente
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  const meta = SECTION_TITLES[section] ?? SECTION_TITLES.panel;

  return (
    <header className="sticky top-0 z-40 border-b border-teal-200/60 bg-gradient-to-r from-white/85 via-teal-50/80 to-amber-50/80 backdrop-blur-xl dark:border-teal-700/40 dark:from-teal-950/70 dark:via-slate-900/60 dark:to-amber-950/40">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <MobileMenuButton onClick={onMenu} />

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-base font-bold text-foreground sm:text-lg">
              {meta.title}
            </h1>
            {connected && (
              <Badge className="hidden sm:inline-flex bg-emerald-500/15 text-emerald-700 border-emerald-400/40 hover:bg-emerald-500/15 dark:text-emerald-300">
                <span className="mr-1 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
                EN VIVO
              </Badge>
            )}
          </div>
          <p className="hidden sm:block text-xs text-muted-foreground truncate">
            {meta.subtitle}
          </p>
        </div>

        {/* Búsqueda (decorativa - filtra en sección alertas) */}
        <div className="relative hidden md:block w-56">
          <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar alertas..."
            className="pl-8 h-9 bg-white/70 dark:bg-slate-900/50"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                const q = (e.target as HTMLInputElement).value;
                if (q) window.location.hash = `q=${encodeURIComponent(q)}`;
              }
            }}
          />
        </div>

        {/* Indicador último evento */}
        <div className="hidden lg:flex items-center gap-2 rounded-full bg-white/60 px-3 py-1.5 text-xs dark:bg-slate-800/60">
          <Activity className="h-3.5 w-3.5 text-teal-600" />
          <span className="text-muted-foreground">Último evento:</span>
          <span className="font-semibold text-foreground">
            {lastEventAt ? formatRelative(lastEventAt) : '—'}
          </span>
        </div>

        {/* Toggle tema */}
        {mounted && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-label="Cambiar tema"
            className="hover:bg-teal-100 dark:hover:bg-teal-900/40"
          >
            <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
          </Button>
        )}

        {/* Exportar (Excel/Word/PPTX/PDF) */}
        <ExportMenu />

        {/* Notificaciones - dentro de la campanita, no molesta la visión */}
        <NotificationsBell onGoTo={onGoTo} />
      </div>
    </header>
  );
}

function formatRelative(date: Date): string {
  const diff = (Date.now() - new Date(date).getTime()) / 1000;
  if (diff < 5) return 'ahora';
  if (diff < 60) return `hace ${Math.floor(diff)}s`;
  if (diff < 3600) return `hace ${Math.floor(diff / 60)}min`;
  return `hace ${Math.floor(diff / 3600)}h`;
}
