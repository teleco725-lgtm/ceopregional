'use client';

import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { Alert } from '@/components/alert-context';
import {
  CATEGORY_LABELS,
  SEVERITY_META,
  SOURCE_META,
  CATEGORY_ICON,
  VERIFICATION_META,
} from '@/lib/alert-types';
import {
  Flame, Waves, Activity, Mountain, Wind, Siren, Biohazard,
  Users, LifeBuoy, CircleAlert, MapPin, Clock, BadgeCheck, BadgeAlert, BadgeX, ShieldCheck,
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
  'badge-check': BadgeCheck,
  'badge-alert': BadgeAlert,
  'badge-x': BadgeX,
};

const SEVERITY_CLASSES: Record<string, string> = {
  INFO: 'border-sky-300/60 bg-sky-50/60 text-sky-800 dark:bg-sky-950/40 dark:text-sky-200',
  AVISO: 'border-yellow-300/60 bg-yellow-50/60 text-yellow-800 dark:bg-yellow-950/40 dark:text-yellow-200',
  ALERTA: 'border-amber-400/70 bg-amber-50/70 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200',
  EMERGENCIA: 'border-orange-500/70 bg-orange-50/70 text-orange-900 dark:bg-orange-950/50 dark:text-orange-200',
  CATASTROFE: 'border-red-500/70 bg-red-50/70 text-red-900 dark:bg-red-950/50 dark:text-red-200',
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

export function AlertCard({
  alert,
  compact = false,
  onClick,
}: {
  alert: Alert;
  compact?: boolean;
  onClick?: () => void;
}) {
  const sev = SEVERITY_META[alert.severity] ?? SEVERITY_META.INFO;
  const src = SOURCE_META[alert.source] ?? { label: alert.source };
  const catLabel = CATEGORY_LABELS[alert.category] ?? alert.category;
  const iconName = CATEGORY_ICON[alert.category] ?? 'circle-alert';
  const Icon = ICONS[iconName] ?? CircleAlert;
  const isHigh = alert.severity === 'EMERGENCIA' || alert.severity === 'CATASTROFE';
  const verifStatus = (alert.verificationStatus ?? 'unverified') as 'verified' | 'unverified' | 'false';
  const verifMeta = VERIFICATION_META[verifStatus] ?? VERIFICATION_META.unverified;
  const VerifIcon = ICONS[verifMeta.icon] ?? BadgeAlert;
  const isFalse = verifStatus === 'false';

  return (
    <Card
      onClick={onClick}
      className={cn(
        'group relative overflow-hidden border-l-4 transition-all',
        SEVERITY_CLASSES[alert.severity],
        onClick && 'cursor-pointer hover:shadow-lg hover:-translate-y-0.5',
        isHigh && 'glow-active',
        isFalse && 'opacity-60',
        compact ? 'p-3' : 'p-4'
      )}
      style={{ borderLeftColor: undefined }}
      title={alert.verificationNote ?? undefined}
    >
      <div className="flex items-start gap-3">
        <span className={cn(
          'grid h-9 w-9 shrink-0 place-items-center rounded-xl',
          isHigh ? 'bg-red-500/15 text-red-600' : 'bg-teal-500/15 text-teal-600',
        )}>
          <Icon className="h-5 w-5" />
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className={cn('font-semibold text-foreground leading-snug', compact ? 'text-sm' : 'text-sm')}>
              {alert.title}
            </p>
            <span className="shrink-0 text-[10px] text-muted-foreground">
              {timeAgo(alert.createdAt)}
            </span>
          </div>
          {!compact && (
            <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
              {alert.description}
            </p>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-5 bg-white/60 dark:bg-slate-900/60">
              {src.label}
            </Badge>
            {/* Badge de verificación: verificada / sin verificar / falsa */}
            <Badge
              variant="outline"
              className={cn('text-[10px] px-1.5 py-0 h-5 border', verifMeta.bgClass, verifMeta.textClass)}
              title={alert.verificationNote ?? verifMeta.description}
            >
              <VerifIcon className="mr-0.5 h-3 w-3" />
              {verifMeta.short}
            </Badge>
            <Badge
              variant="secondary"
              className={cn(
                'text-[10px] px-1.5 py-0 h-5',
                SEVERITY_CLASSES[alert.severity],
                'border'
              )}
            >
              {sev.label}
            </Badge>
            <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-5">
              {catLabel}
            </Badge>
            {alert.sector && (
              <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                <MapPin className="h-3 w-3" />
                {alert.sector}
              </span>
            )}
            {alert.tideLevel && (
              <Badge
                className={cn(
                  'text-[10px] px-1.5 py-0 h-5',
                  alert.tideLevel === 'ALTA'
                    ? 'bg-cyan-600 text-white'
                    : alert.tideLevel === 'MEDIA'
                    ? 'bg-cyan-400 text-cyan-950'
                    : 'bg-cyan-200 text-cyan-900',
                )}
              >
                Marea {alert.tideLevel.toLowerCase()}
              </Badge>
            )}
          </div>
        </div>
      </div>
      {isHigh && (
        <span className="absolute right-0 top-0 h-1 w-full bg-gradient-to-r from-red-500 via-orange-500 to-amber-500" />
      )}
    </Card>
  );
}
