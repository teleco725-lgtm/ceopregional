'use client';

import { useAlerts } from '@/components/alert-context';
import { Card } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { SOURCE_META } from '@/lib/alert-types';
import type { AlertSourceKey } from '@/lib/alert-types';
import {
  Flame, ShieldCheck, Waves, Anchor, Siren, Radio, TreePine, Zap, RefreshCw, Landmark,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const CATEGORY_ICON: Record<string, LucideIcon> = {
  official: ShieldCheck,
  forest: TreePine,
  maritime: Anchor,
  fire: Flame,
  police: Siren,
  radio: Radio,
  municipal: Landmark,
};

const TONE_BG: Record<string, string> = {
  amber: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  green: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  cyan: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300',
  teal: 'bg-teal-500/15 text-teal-700 dark:text-teal-300',
  red: 'bg-red-500/15 text-red-700 dark:text-red-300',
  slate: 'bg-slate-500/15 text-slate-700 dark:text-slate-300',
  violet: 'bg-violet-500/15 text-violet-700 dark:text-violet-300',
  orange: 'bg-orange-500/15 text-orange-700 dark:text-orange-300',
};

export function SourceStatusPanel() {
  const { sources, toggleSource, simulateAlert } = useAlerts();

  if (!sources.length) {
    return (
      <Card className="p-4">
        <p className="text-sm text-muted-foreground">Cargando fuentes...</p>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden border-teal-200/50 dark:border-teal-800/40">
      <div className="flex items-center justify-between border-b border-teal-200/50 bg-gradient-to-r from-teal-50 to-amber-50 px-4 py-3 dark:border-teal-800/40 dark:from-teal-950/40 dark:to-amber-950/20">
        <div>
          <h3 className="text-sm font-semibold text-foreground">Fuentes de alerta monitoreadas</h3>
          <p className="text-xs text-muted-foreground">7 fuentes oficiales y ciudadanas · Región Valparaíso</p>
        </div>
        <Badge variant="outline" className="bg-white dark:bg-slate-900">
          {sources.filter((s) => s.enabled).length}/{sources.length} activas
        </Badge>
      </div>

      <div className="divide-y divide-teal-100/60 dark:divide-teal-800/30">
        {sources.map((s) => {
          const meta = SOURCE_META[s.key] ?? { tone: 'slate', label: s.key, category: s.category };
          const CatIcon = CATEGORY_ICON[s.category] ?? Zap;
          const tone = TONE_BG[meta.tone] ?? TONE_BG.slate;
          return (
            <div key={s.key} className="flex items-center gap-3 px-4 py-3 hover:bg-teal-50/40 dark:hover:bg-teal-950/20">
              <span className={cn('grid h-9 w-9 place-items-center rounded-xl', tone)}>
                <CatIcon className="h-4 w-4" />
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-medium text-foreground">
                    {s.displayName || meta.label}
                  </p>
                  <StatusDot status={s.lastStatus} enabled={s.enabled} />
                </div>
                <p className="text-[11px] text-muted-foreground">
                  {s.lastPoll
                    ? `Últ. emisión ${timeAgo(s.lastPoll)} · ${s.alertsEmitted} alertas`
                    : 'Sin emisiones aún'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => simulateAlert(s.key)}
                  disabled={!s.enabled}
                  className="h-7 px-2 text-[11px] hover:bg-amber-100 dark:hover:bg-amber-900/30"
                  title="Simular emisión inmediata"
                >
                  <RefreshCw className="h-3 w-3 mr-1" />
                  Simular
                </Button>
                <Switch
                  checked={s.enabled}
                  onCheckedChange={(v) => toggleSource(s.key as AlertSourceKey, v)}
                  aria-label={`Activar fuente ${s.displayName}`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function StatusDot({ status, enabled }: { status: string; enabled: boolean }) {
  if (!enabled) return <span className="text-[10px] text-muted-foreground">inactiva</span>;
  const map: Record<string, { c: string; t: string }> = {
    OK: { c: 'bg-emerald-500', t: 'operativa' },
    DEGRADED: { c: 'bg-amber-500', t: 'degradada' },
    ERROR: { c: 'bg-red-500', t: 'error' },
    UNKNOWN: { c: 'bg-slate-400', t: 'desconocida' },
  };
  const m = map[status] ?? map.UNKNOWN;
  return (
    <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
      <span className={cn('h-1.5 w-1.5 rounded-full', m.c)} />
      {m.t}
    </span>
  );
}

function timeAgo(iso: string): string {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 5) return 'ahora';
  if (diff < 60) return `${Math.floor(diff)}s`;
  if (diff < 3600) return `${Math.floor(diff / 60)}min`;
  return `${Math.floor(diff / 3600)}h`;
}
