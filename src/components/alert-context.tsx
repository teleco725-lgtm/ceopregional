'use client';

import React, {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {
  AlertSourceKey,
  AlertCategory,
  AlertSeverity,
  TideLevel,
} from '@/lib/alert-types';
import { SEVERITY_META, SOURCE_META } from '@/lib/alert-types';
import { useNotificationPermission } from '@/hooks/use-notification-permission';

export interface Alert {
  id?: string;
  externalId: string;
  source: AlertSourceKey;
  category: AlertCategory;
  severity: AlertSeverity;
  status: string;
  title: string;
  description: string;
  region: string;
  province?: string | null;
  commune: string;
  sector?: string | null;
  latitude: number;
  longitude: number;
  tideLevel?: TideLevel | null;
  windSpeedKt?: number | null;
  humidity?: number | null;
  temperature?: number | null;
  rawPayload?: any;
  verificationStatus?: 'verified' | 'unverified' | 'false';
  verificationNote?: string | null;
  verificationConfidence?: number | null;
  createdAt: string;
}

export interface SourceStatus {
  key: AlertSourceKey;
  displayName: string;
  category: string;
  enabled: boolean;
  lastPoll: string | null;
  lastStatus: 'OK' | 'DEGRADED' | 'ERROR' | 'UNKNOWN';
  alertsEmitted: number;
  notes?: string;
}

interface AlertContextValue {
  alerts: Alert[];
  liveAlerts: Alert[]; // alertas nuevas recibidas en esta sesión vía WS
  sources: SourceStatus[];
  connected: boolean;
  unreadCount: number;
  lastEventAt: Date | null;
  markAllRead: () => void;
  toggleSource: (key: AlertSourceKey, enabled: boolean) => void;
  simulateAlert: (source: AlertSourceKey) => void;
  addHistoricalAlerts: (alerts: Alert[]) => void;
  clearLive: () => void;
  notifyPermission: NotificationPermission;
  requestNotifyPermission: () => void;
}

const AlertContext = createContext<AlertContextValue | null>(null);

export function useAlerts() {
  const ctx = useContext(AlertContext);
  if (!ctx) throw new Error('useAlerts debe usarse dentro de <AlertProvider>');
  return ctx;
}

const MAX_LIVE_ALERTS = 200;

export function AlertProvider({ children }: { children: React.ReactNode }) {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [liveAlerts, setLiveAlerts] = useState<Alert[]>([]);
  const [sources, setSources] = useState<SourceStatus[]>([]);
  const [connected, setConnected] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [lastEventAt, setLastEventAt] = useState<Date | null>(null);
  const seenExternalIds = useRef<Set<string>>(new Set());

  // Permisos de notificación nativa (para alertas cuando la página está inactiva)
  const {
    permission: notifyPermission,
    requestPermission: requestNotifyPermission,
    notifyIfHidden,
  } = useNotificationPermission();

  const addHistoricalAlerts = useCallback((incoming: Alert[]) => {
    if (!incoming.length) return;
    setAlerts((prev) => {
      const merged = [...prev];
      const seen = new Set(merged.map((a) => a.externalId + '|' + a.source));
      for (const a of incoming) {
        const k = a.externalId + '|' + a.source;
        if (!seen.has(k)) {
          seen.add(k);
          merged.push(a);
        }
      }
      merged.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
      return merged.slice(0, 1000);
    });
  }, []);

  const handleNewAlert = useCallback(
    (payload: Alert) => {
      const key = payload.externalId + '|' + payload.source;
      if (seenExternalIds.current.has(key)) return;
      seenExternalIds.current.add(key);
      if (seenExternalIds.current.size > 5000) {
        seenExternalIds.current = new Set(
          [...seenExternalIds.current].slice(-2500)
        );
      }
      setLiveAlerts((prev) => [payload, ...prev].slice(0, MAX_LIVE_ALERTS));
      setAlerts((prev) => [payload, ...prev].slice(0, 1000));
      setLastEventAt(new Date());
      setUnreadCount((c) => Math.min(c + 1, 99));

      const sev = SEVERITY_META[payload.severity] ?? SEVERITY_META.INFO;
      const srcMeta = SOURCE_META[payload.source] ?? { label: payload.source };

      // Las notificaciones visuales van DENTRO de la campanita (panel)
      // para no molestar la visión del usuario.
      // Solo disparamos notificación nativa del SO si la página está oculta.
      const isHigh =
        payload.severity === 'EMERGENCIA' || payload.severity === 'CATASTROFE';
      notifyIfHidden({
        title: `[${sev.label}] ${payload.title}`,
        body: `${srcMeta.label} · ${payload.sector ?? payload.commune}`,
        tag: key,
        requireInteraction: isHigh,
        severity: payload.severity,
      });
    },
    [notifyIfHidden]
  );

  const toggleSource = useCallback((key: AlertSourceKey, enabled: boolean) => {
    setSources((prev) =>
      prev.map((s) =>
        s.key === key ? { ...s, enabled, lastStatus: enabled ? 'OK' : 'UNKNOWN' } : s
      )
    );
    // PATCH persiste en DB y el backend reenvía 'source:toggle' al alerts-service
    // vía el proxy SSE (server-side socket.io-client).
    void fetch(`/api/alert-sources?id=${key}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled }),
    });
  }, []);

  const simulateAlert = useCallback((source: AlertSourceKey) => {
    void fetch('/api/alerts/simulate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ source }),
    });
  }, []);

  const markAllRead = useCallback(() => setUnreadCount(0), []);
  const clearLive = useCallback(() => setLiveAlerts([]), []);

  useEffect(() => {
    let es: EventSource | null = null;
    let pollingTimer: ReturnType<typeof setInterval> | null = null;
    let sseErrorCount = 0;
    let disposed = false;

    const startPolling = () => {
      if (pollingTimer) return;
      setConnected(true); // mostrar "Conectado (actualización cada 20 s)"
      const poll = async () => {
        try {
          const r = await fetch('/api/alerts?limit=30');
          if (r.ok) {
            const j = await r.json();
            if (Array.isArray(j.alerts)) addHistoricalAlerts(j.alerts);
          }
          // Fuentes activas desde BD
          const sr = await fetch('/api/alert-sources');
          if (sr.ok) {
            const sj = await sr.json();
            if (Array.isArray(sj.sources)) setSources(sj.sources);
          }
        } catch { /* silencioso */ }
      };
      void poll();
      pollingTimer = setInterval(poll, 20000);
    };

    const stopPolling = () => {
      if (pollingTimer) { clearInterval(pollingTimer); pollingTimer = null; }
    };

    const startSSE = () => {
      es = new EventSource('/api/alerts/stream');

      const onOpen = () => { sseErrorCount = 0; setConnected(true); };
      const onError = () => {
        setConnected(false);
        sseErrorCount++;
        if (sseErrorCount >= 2 && !disposed) {
          // Tras 2 fallos seguidos, cambiar a polling
          es?.close();
          es = null;
          startPolling();
        }
      };
      const onHello = () => setConnected(true);
      const onSources = (e: MessageEvent) => {
        try { setSources(JSON.parse(e.data) as SourceStatus[]); } catch {}
      };
      const onAlert = (e: MessageEvent) => {
        try { handleNewAlert(JSON.parse(e.data) as Alert); } catch {}
      };

      es.addEventListener('open', onOpen);
      es.addEventListener('error', onError);
      es.addEventListener('hello', onHello as EventListener);
      es.addEventListener('sources:list', onSources as EventListener);
      es.addEventListener('source:status', onSources as EventListener);
      es.addEventListener('alert:new', onAlert as EventListener);
    };

    startSSE();

    return () => {
      disposed = true;
      es?.close();
      stopPolling();
    };
  }, [handleNewAlert, addHistoricalAlerts]);

  const value = useMemo<AlertContextValue>(
    () => ({
      alerts,
      liveAlerts,
      sources,
      connected,
      unreadCount,
      lastEventAt,
      markAllRead,
      toggleSource,
      simulateAlert,
      addHistoricalAlerts,
      clearLive,
      notifyPermission,
      requestNotifyPermission,
    }),
    [
      alerts,
      liveAlerts,
      sources,
      connected,
      unreadCount,
      lastEventAt,
      markAllRead,
      toggleSource,
      simulateAlert,
      addHistoricalAlerts,
      clearLive,
      notifyPermission,
      requestNotifyPermission,
    ]
  );

  return <AlertContext.Provider value={value}>{children}</AlertContext.Provider>;
}
