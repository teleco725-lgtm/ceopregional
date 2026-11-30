// instrumentation.ts — Se ejecuta AUTOMÁTICAMENTE al iniciar el servidor Next.js
// En Vercel usa la URL del deploy; en local usa localhost.
import { getAlertEngine } from '@/lib/alert-engine';

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const engine = getAlertEngine();
    console.log('[instrumentation] Motor de alertas iniciado automáticamente');

    // URL base: en Vercel usa VERCEL_URL, en local usa localhost
    const baseUrl = process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : process.env.DEPLOY_URL
      ? process.env.DEPLOY_URL
      : 'http://localhost:3000';

    const scanReal = async () => {
      try {
        await fetch(`${baseUrl}/api/sources/scan-real`, { method: 'POST' });
        console.log('[instrumentation] Escaneo de fuentes reales completado');
      } catch (e) {
        console.error('[instrumentation] Error en escaneo real:', e);
      }
    };

    const scanPress = async () => {
      try {
        await fetch(`${baseUrl}/api/sources/scan-press`, { method: 'POST' });
        console.log('[instrumentation] Escaneo de prensa regional completado');
      } catch (e) {
        console.error('[instrumentation] Error en escaneo prensa:', e);
      }
    };

    const autoPurge = async () => {
      try {
        await fetch(`${baseUrl}/api/alerts/purge-non-real`, { method: 'POST' });
        console.log('[instrumentation] Purge automático completado');
      } catch (e) {
        console.error('[instrumentation] Error en purge:', e);
      }
    };

    // En Vercel serverless, no programar intervalos (no funcionan)
    // Solo ejecutar en local o cuando hay un servidor persistente
    if (!process.env.VERCEL) {
      setTimeout(() => {
        void scanReal();
        void scanPress();
      }, 10000);

      setInterval(scanReal, 5 * 60 * 1000);
      setInterval(scanPress, 10 * 60 * 1000);
      setInterval(autoPurge, 15 * 60 * 1000);
      console.log('[instrumentation] Backend automatizado: escaneos cada 5/10min, purge cada 15min');
    } else {
      // En Vercel, ejecutar una vez al arrancar
      setTimeout(() => { void scanReal(); void scanPress(); }, 5000);
      console.log('[instrumentation] Vercel: escaneo inicial programado');
    }
  }
}
