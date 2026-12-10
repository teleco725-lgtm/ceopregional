'use client';

import { useCallback, useEffect, useState, useRef } from 'react';

interface NotifyOpts {
  title: string;
  body?: string;
  tag?: string;
  requireInteraction?: boolean;
  data?: unknown;
}

// Sonidos de alerta generados con Web Audio API (no requieren archivos externos)
const ALERT_SOUNDS = {
  emergency: { freq: 880, duration: 0.5, repeat: 3, gap: 0.15 },   // 3 pitidos agudos
  alert: { freq: 660, duration: 0.3, repeat: 2, gap: 0.12 },        // 2 pitidos medios
  info: { freq: 440, duration: 0.2, repeat: 1, gap: 0 },            // 1 pitido grave
};

function playAlertSound(severity: string) {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const config = severity === 'EMERGENCIA' || severity === 'CATASTROFE'
      ? ALERT_SOUNDS.emergency
      : severity === 'ALERTA'
      ? ALERT_SOUNDS.alert
      : ALERT_SOUNDS.info;

    for (let i = 0; i < config.repeat; i++) {
      const startTime = ctx.currentTime + i * (config.duration + config.gap);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = config.freq;
      gain.gain.setValueAtTime(0, startTime);
      gain.gain.linearRampToValueAtTime(0.3, startTime + 0.02);
      gain.gain.linearRampToValueAtTime(0, startTime + config.duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + config.duration);
    }
    // Cerrar el contexto despues de que termine el sonido
    setTimeout(() => { try { ctx.close(); } catch {} }, (config.repeat * (config.duration + config.gap) + 0.2) * 1000);
  } catch (e) {
    // AudioContext puede fallar si no hay interaccion del usuario
  }
}

// Leer la alerta en voz alta usando Web Speech API (TTS del navegador)
function speakAlert(title: string, body?: string, severity?: string) {
  try {
    if (!('speechSynthesis' in window)) return;
    // Cancelar cualquier lectura anterior
    window.speechSynthesis.cancel();

    // Construir el texto a leer
    const severityLabel = severity === 'EMERGENCIA' ? 'Emergencia' :
                          severity === 'CATASTROFE' ? 'Catastrófica' :
                          severity === 'ALERTA' ? 'Alerta' :
                          severity === 'AVISO' ? 'Aviso' : '';
    const text = severityLabel
      ? `${severityLabel}. ${title}. ${body ?? ''}`
      : `${title}. ${body ?? ''}`;

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'es-CL'; // Español de Chile
    utterance.rate = 1.0;
    utterance.pitch = severity === 'EMERGENCIA' || severity === 'CATASTROFE' ? 1.2 : 1.0;
    utterance.volume = 1.0;

    // Intentar usar una voz en español si esta disponible
    const voices = window.speechSynthesis.getVoices();
    const esVoice = voices.find(v => v.lang.startsWith('es'));
    if (esVoice) utterance.voice = esVoice;

    window.speechSynthesis.speak(utterance);
  } catch (e) {
    // speechSynthesis puede fallar en algunos navegadores
  }
}

export function useNotificationPermission() {
  const [permission, setPermission] = useState<NotificationPermission>(
    typeof Notification === 'undefined' ? 'denied' : Notification.permission
  );
  const ttsEnabledRef = useRef(true);

  useEffect(() => {
    if (typeof Notification === 'undefined') return;
    const handler = () => setPermission(Notification.permission);
    const onFocus = () => setPermission(Notification.permission);
    document.addEventListener('visibilitychange', onFocus);
    return () => document.removeEventListener('visibilitychange', onFocus);
  }, []);

  // Cargar voces de TTS (algunos navegadores las cargan asincronamente)
  useEffect(() => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.getVoices();
      };
    }
  }, []);

  const requestPermission = useCallback(async () => {
    if (typeof Notification === 'undefined') {
      setPermission('denied');
      return 'denied' as NotificationPermission;
    }
    try {
      const p = await Notification.requestPermission();
      setPermission(p);
      // Activar TTS y audio al conceder permiso
      if (p === 'granted') {
        ttsEnabledRef.current = true;
        // Reproducir sonido de confirmacion
        playAlertSound('INFO');
        speakAlert('Notificaciones activadas. El sistema leerá las alertas en voz alta.');
      }
      return p;
    } catch {
      setPermission('denied');
      return 'denied' as NotificationPermission;
    }
  }, []);

  const notifyIfHidden = useCallback(
    (opts: NotifyOpts & { severity?: string }) => {
      const severity = opts.severity || 'INFO';

      // 1. Reproducir sonido de alerta (siempre, incluso si la pagina esta visible)
      playAlertSound(severity);

      // 2. Leer la alerta en voz alta (TTS)
      if (ttsEnabledRef.current) {
        speakAlert(opts.title, opts.body, severity);
      }

      // 3. Notificacion nativa del navegador (si la pagina esta oculta)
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
          silent: true, // El sonido ya lo reproducimos arriba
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
