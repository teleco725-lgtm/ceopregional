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
 */
export function useNotificationPermission() {
  const [permission, setPermission] = useState<NotificationPermission>(
    typeof Notification === 'undefined' ? 'denied' : Notification.permission
  );

  useEffect(() => {
    if (typeof Notification === 'undefined') return;
    const handler = () => setPermission(Notification.permission);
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
        if (!opts.requireInteraction) {
          setTimeout(() => {
            try { n.close(); } catch {}
          }, 8000);
        }
      } catch (e) {
        console.warn('Notification failed', e);
      }
    },
    [permission]
  );

  return { permission, requestPermission, notifyIfHidden };
}