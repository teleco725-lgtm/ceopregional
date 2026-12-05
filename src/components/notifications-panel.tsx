'use client';

import { useEffect, useState, useMemo } from "react";
import { useAlerts } from '@/components/alert-context';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import {
  SOURCE_META, SEVERITY_META, CATEGORY_LABELS, CATEGORY_ICON,
} from '@/lib/alert-types';
import type { Alert } from '@/components/alert-context';
import type { SectionKey } from '@/components/app-shell';
import {
  Bell, CheckCheck, BellOff, ArrowRight, Flame, Waves, Activity,
  Mountain, Wind, Siren, Biohazard, Users, LifeBuoy, CircleAlert, MapPin,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

const ICONS: Record<string, LucideIcon> = {
  flame: Flame,
  waves: Waves,
  activity: Activity,
  mountain: Mountain,
  wind: Wind,
  siren: Siren,
  biohazard: Biohazard,
  users: Users,
  'life-buoy': LifeBuoy,
  'circle-alert': CircleAlert,
};

const SEVERITY_STRIPE: Record<string, string> = {
  INFO: 'bg-sky-500',
  AVISO: 'bg-yellow-500',
  ALERTA: 'bg-amber-500',
  EMERGENCIA: 'bg-orange-500',
  CATASTROFE: 'bg-red-500',
};

function timeAgo(iso: string): string {
  const d = new Date(iso).getTime();
  const diff = (Date.now() - d) / 1000;
  if (diff < 5) return 'ahora';
  if (diff < 60) return `hace ${Math.floor(diff)}s`;
  if (diff < 3600) return `hace ${Math.floor(diff / 60)}min`;
  if (diff < 86400) return `hace ${Math.floor(diff / 3600)}h`;
  return new Date(iso).toLocaleDateString('es-CL', { day: '2-digit', month: 'short' });
}

export function NotificationsBell({ onGoTo }: { onGoTo?: (s: SectionKey) => void }) {
  const { liveAlerts, unreadCount, markAllRead, connected } = useAlerts();
  const [open, setOpen] = useState(false);
  const [dbAlerts, setDbAlerts] = useState<any[]>([]);

  // Cargar alertas recientes de la BD además de las del SSE
  useEffect(() => {
    const load = async () => {
      try {
        const r = await fetch('/api/alerts?limit=30');
        if (r.ok) {
          const j = await r.json();
          setDbAlerts(j.alerts ?? []);
        }
      } catch {}
    };
    load();
    const i = setInterval(load, 30000);
    return () => clearInterval(i);
  }, []);

  // Combinar alertas del SSE (liveAlerts) con las de la BD (dbAlerts)
  const allAlerts = useMemo(() => {
    const seen = new Set<string>();
    const combined = [...liveAlerts, ...dbAlerts].filter((a) => {
      const k = a.externalId + '|' + a.source;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    return combined.slice(0, 30);
  }, [liveAlerts, dbAlerts]);

  const recent = allAlerts;
  const hasUnread = unreadCount > 0 || allAlerts.length > 0;

  const handleOpenChange = (v: boolean) => {
    setOpen(v);
    if (v && hasUnread) {
      setTimeout(() => markAllRead(), 1500);
    }
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn(
            'relative hover:bg-teal-100 dark:hover:bg-teal-900/40'
          )}
          aria-label={`Notificaciones${hasUnread ? ` (${unreadCount} sin leer)` : ''}`}
        >
          <Bell className={cn('h-5 w-5', hasUnread && 'text-amber-600 dark:text-amber-400')} />
          {hasUnread && (
            <span className={cn(
              'absolute -top-0.5 -right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-white shadow-lg ring-2 ring-background animate-in zoom-in-50',
            )}>
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="w-[min(92vw,420px)] p-0 border-teal-200/60 dark:border-teal-800/40"
        sideOffset={8}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-teal-200/50 bg-gradient-to-r from-teal-50 to-amber-50 px-4 py-3 dark:border-teal-800/40 dark:from-teal-950/40 dark:to-amber-950/20">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-teal-600" />
            <h3 className="text-sm font-semibold text-foreground">Notificaciones</h3>
            {hasUnread ? (
              <Badge className="text-[10px] h-5 bg-amber-500 text-white">
                {unreadCount} sin leer
              </Badge>
            ) : (
              <Badge variant="outline" className="text-[10px] h-5 bg-white dark:bg-slate-900">
                {connected ? 'En vivo' : 'Sin señal'}
              </Badge>
            )}
          </div>
          <Button
            size="sm"
            variant="ghost"
            onClick={markAllRead}
            disabled={!hasUnread}
            className="h-7 text-[11px] gap-1"
            title="Marcar todas como leídas"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Marcar leídas
          </Button>
        </div>

        {/* Lista */}
        {recent.length === 0 ? (
          <div className="px-6 py-10 text-center">
            <BellOff className="mx-auto h-10 w-10 text-muted-foreground/40" />
            <p className="mt-2 text-sm font-medium text-foreground">Sin notificaciones</p>
            <p className="text-xs text-muted-foreground">
              {connected
                ? 'Las alertas aparecerán aquí cuando lleguen'
                : 'Reconectando al servicio de alertas…'}
            </p>
          </div>
        ) : (
          <ScrollArea className="max-h-[60vh]">
            <div className="divide-y divide-teal-100/60 dark:divide-teal-800/30">
              {recent.map((a, i) => (
                <NotificationItem key={a.externalId + a.source + i} alert={a} />
              ))}
            </div>
          </ScrollArea>
        )}

        {/* Footer */}
        {recent.length > 0 && (
          <div className="border-t border-teal-200/50 p-2 dark:border-teal-800/40">
            <Button
              size="sm"
              variant="ghost"
              className="w-full h-8 text-xs justify-center"
              onClick={() => {
                setOpen(false);
                onGoTo?.('alertas');
              }}
            >
              Ver todas las alertas
              <ArrowRight className="ml-1 h-3 w-3" />
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

function NotificationItem({ alert }: { alert: Alert }) {
  const sev = SEVERITY_META[alert.severity] ?? SEVERITY_META.INFO;
  const src = SOURCE_META[alert.source] ?? { label: alert.source };
  const catLabel = CATEGORY_LABELS[alert.category] ?? alert.category;
  const iconName = CATEGORY_ICON[alert.category] ?? 'circle-alert';
  const Icon = ICONS[iconName] ?? CircleAlert;
  const isHigh = alert.severity === 'EMERGENCIA' || alert.severity === 'CATASTROFE';
  const stripe = SEVERITY_STRIPE[alert.severity] ?? 'bg-slate-400';

  return (
    <div className={cn(
      'relative flex items-start gap-2.5 px-3 py-2.5 transition-colors hover:bg-teal-50/50 dark:hover:bg-teal-950/20',
      isHigh && 'bg-red-50/40 dark:bg-red-950/10',
    )}>
      <span className={cn('absolute left-0 top-0 h-full w-1', stripe)} />
      <span className={cn(
        'mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg',
        isHigh ? 'bg-red-500/15 text-red-600' : 'bg-teal-500/15 text-teal-600',
      )}>
        <Icon className="h-3.5 w-3.5" />
      </span>
      <div className="flex-1 min-w-0">
        <p className={cn(
          'text-xs font-medium leading-snug text-foreground line-clamp-2',
          isHigh && 'font-semibold',
        )}>
          {alert.title}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-muted-foreground">
          <span className="font-medium" style={{ color: undefined }}>
            {src.label}
          </span>
          <span>·</span>
          <span className={cn('font-semibold', `text-${sev.tone}-600 dark:text-${sev.tone}-400`)}>
            {sev.label}
          </span>
          {alert.sector && (
            <>
              <span>·</span>
              <span className="inline-flex items-center gap-0.5 truncate">
                <MapPin className="h-2.5 w-2.5" />
                {alert.sector}
              </span>
            </>
          )}
          <span className="ml-auto shrink-0">{timeAgo(alert.createdAt)}</span>
        </div>
        <span className="sr-only">{catLabel}</span>
      </div>
    </div>
  );
}
