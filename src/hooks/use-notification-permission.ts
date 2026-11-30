'use client';

import { useCallback, useEffect, useState } from 'react';

interface NotifyOpts {
  title: string;
  body?: string;
  tag?: string;
  requireInteraction?: boolean;
  data?: unknown;
}

/**
 * Hook que gestiona permisos de Notification API y dispara notificaciones
 * nativas cuando la página está inactiva (document.hidden === true).
 * Esto cubre el requerimiento "funcione cuando la página esté inactiva":
 * - Si la pestaña está en background, el WS sigue corriendo y dispara
 *   una notificación nativa del SO (si se concedió permiso).
 * - Las notificaciones marcadas con requireInteraction permanecen hasta
 *   que el usuario interactúa (alertas de severidad alta).
 */
export function useNotificationPermission() {
  const [permission, setPermission] = useState<NotificationPermission>(
    typeof Notification === 'undefined' ? 'denied' : Notification.permission
  );

  useEffect(() => {
    if (typeof Notification === 'undefined') return;
    const handler = () => setPermission(Notification.permission);
    // Some browsers don't fire change event - poll on focus
    const onFocus = () => setPermission(Notification.permission);
    document.addEventListener('visibilitychange', onFocus);
    return () => document.removeEventListener('visibilitychange', onFocus);
  }, []);

  const requestPermission = useCallback(async () => {
    if (typeof Notification === 'undefined') {
      setPermission('denied');
      return 'denied' as NotificationPermission;
    }
    try {
      const p = await Notification.requestPermission();
      setPermission(p);
      return p;
    } catch {
      setPermission('denied');
      return 'denied' as NotificationPermission;
    }
  }, []);

  const notifyIfHidden = useCallback(
    (opts: NotifyOpts) => {
      if (typeof Notification === 'undefined') return;
      if (permission !== 'granted') return;
      // Solo mostrar si la página NO está visible - respeta al usuario activo
      // pero SIEMPRE disparamos para alertas EMERGENCIA/CATASTROFE (requireInteraction)
      const isHidden = typeof document !== 'undefined' && document.hidden;
      if (!isHidden && !opts.requireInteraction) return;
      try {
        const n = new Notification(opts.title, {
          body: opts.body,
          tag: opts.tag,
          requireInteraction: opts.requireInteraction,
          data: opts.data as any,
          silent: false,
        });
        n.onclick = () => {
          window.focus();
          n.close();
        };
        // Auto-cerrar a los 8s si no es requireInteraction
        if (!opts.requireInteraction) {
          setTimeout(() => {
            try { n.close(); } catch {}
          }, 8000);
        }
      } catch (e) {
        // Notification API puede fallar en algunos contextos - silencioso
        console.warn('Notification failed', e);
      }
    },
    [permission]
  );

  return { permission, requestPermission, notifyIfHidden };
}
