// Caché en memoria simple para reducir queries a la BD
const cache = new Map<string, { data: unknown; expiry: number }>();

export function getCached<T>(key: string): T | null {
  const entry = cache.get(key);
  if (entry && Date.now() < entry.expiry) {
    return entry.data as T;
  }
  return null;
}

export function setCached(key: string, data: unknown, ttlMs: number = 30000) {
  cache.set(key, { data, expiry: Date.now() + ttlMs });
}
