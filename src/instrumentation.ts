export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { getAlertEngine } = await import('@/lib/alert-engine');
    getAlertEngine();
    console.log('[instrumentation] Motor iniciado');
  }
}
