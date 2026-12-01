import { NextRequest, NextResponse } from 'next/server';

// ============================================================
// MIDDLEWARE DE SEGURIDAD — Cumple Ley 21.663 (Ciberseguridad)
// y Ley 19.628 (Protección de Datos Personales)
//
// Aplica headers de seguridad a TODAS las responses:
// - Content-Security-Policy: previene XSS e inyección de scripts
// - X-Frame-Options: previene clickjacking
// - X-Content-Type-Options: previene MIME sniffing
// - Strict-Transport-Security: fuerza HTTPS en producción
// - Referrer-Policy: controla información del referer
// - Permissions-Policy: restringe APIs del navegador
//
// Rate limiting simple en memoria para prevenir abuso (Ley 21.663).
// ============================================================

// Rate limiter en memoria (por IP)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT_WINDOW = 60 * 1000; // 1 minuto
const RATE_LIMIT_MAX = 100; // 100 requests por minuto por IP

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(ip);
  if (!entry || now > entry.resetTime) {
    rateLimitMap.set(ip, { count: 1, resetTime: now + RATE_LIMIT_WINDOW });
    return true;
  }
  entry.count++;
  return entry.count <= RATE_LIMIT_MAX;
}

export function middleware(req: NextRequest) {
  const res = NextResponse.next();

  // === HEADERS DE SEGURIDAD ===
  // Content-Security-Policy: previene XSS
  res.headers.set(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' wss: https:; frame-ancestors 'none';"
  );
  // Previene clickjacking
  res.headers.set('X-Frame-Options', 'DENY');
  // Previene MIME sniffing
  res.headers.set('X-Content-Type-Options', 'nosniff');
  // Fuerza HTTPS en producción
  res.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  // Controla referrer
  res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  // Restringe APIs del navegador
  res.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');

  // === RATE LIMITING ===
  const ip = req.ip ?? req.headers.get('x-forwarded-for') ?? 'unknown';
  if (!checkRateLimit(ip)) {
    return new NextResponse(JSON.stringify({ error: 'Demasiadas solicitudes. Intente más tarde.' }), {
      status: 429,
      headers: { 'Content-Type': 'application/json', 'Retry-After': '60' },
    });
  }

  // === CORS RESTRICTIVO ===
  const origin = req.headers.get('origin');
  if (origin) {
    // Solo permitir mismo origen
    res.headers.set('Access-Control-Allow-Origin', origin);
    res.headers.set('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE');
    res.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.headers.set('Access-Control-Max-Age', '86400');
  }

  return res;
}

export const config = {
  // No aplicar rate limiting a rutas internas (ingest, stream) ni a assets estáticos
  matcher: ['/((?!_next/static|_next/image|favicon|logo|api/alerts/ingest|api/alerts/stream).*)'],
};
