'use client';

import { useEffect, useState } from 'react';
import { useAlerts } from '@/components/alert-context';
import { Bell, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

/**
 * Puerta de permiso de notificaciones - banner sutil que pide autorización
 * al usuario para mostrar notificaciones nativas cuando la página esté inactiva.
 * Respeta "no ser molestoso": solo aparece una vez por sesión y se puede cerrar.
 */
export function NotificationPermissionGate() {
  const { notifyPermission, requestNotifyPermission } = useAlerts();
  const [dismissed, setDismissed] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Patrón estándar de hidratación cliente + lectura de storage
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
    const d = sessionStorage.getItem('notify-gate-dismissed');
    if (d === '1') {
      setDismissed(true);
    }
  }, []);

  if (!mounted) return null;
  if (notifyPermission === 'granted') return null;
  if (notifyPermission === 'denied') return null;
  if (dismissed) return null;

  return (
    <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 px-3 animate-in slide-in-from-bottom-4 duration-300">
      <div className="flex items-center gap-3 rounded-2xl border border-amber-300/60 bg-gradient-to-r from-teal-50 to-amber-50 px-4 py-3 shadow-2xl backdrop-blur dark:from-teal-950/80 dark:to-amber-950/40">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-amber-500 text-white shadow-lg">
          <Bell className="h-4 w-4" />
        </span>
        <div className="text-sm">
          <p className="font-semibold text-foreground">
            Activa notificaciones nativas
          </p>
          <p className="text-xs text-muted-foreground">
            Recibe alertas de SENAPRED, CONAF, SHOA, Bomberos y Carabineros con sonido y voz que lee cada alerta, aunque la pestaña esté inactiva.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            onClick={() => {
              void requestNotifyPermission();
              sessionStorage.setItem('notify-gate-dismissed', '1');
              setDismissed(true);
            }}
            className="bg-gradient-to-r from-teal-600 to-amber-500 text-white hover:opacity-90"
          >
            Permitir
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={() => {
              sessionStorage.setItem('notify-gate-dismissed', '1');
              setDismissed(true);
            }}
            aria-label="Cerrar aviso"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
