// Lightweight in-memory TTL + in-flight deduplication cache + Supabase circuit breaker.
// Prevents redundant or hanging Supabase network round-trips across route transitions.

interface CacheEntry<T> {
  data: T
  expiresAt: number
}

const dataCache = new Map<string, CacheEntry<unknown>>()
const inflightRequests = new Map<string, Promise<unknown>>()

const DEFAULT_TTL_MS = 120_000 // 2 minutes
const CIRCUIT_COOLDOWN_MS = 90_000 // 90 seconds skip after a timeout/network failure

let supabaseSkipUntil = 0

export function isSupabaseTemporarilyOffline(): boolean {
  return Date.now() < supabaseSkipUntil
}

export function markSupabaseOffline(): void {
  supabaseSkipUntil = Date.now() + CIRCUIT_COOLDOWN_MS
}

export async function cachedFetch<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttlMs: number = DEFAULT_TTL_MS
): Promise<T> {
  const now = Date.now()
  const cached = dataCache.get(key)
  if (cached && cached.expiresAt > now) {
    return cached.data as T
  }

  const inflight = inflightRequests.get(key)
  if (inflight) {
    return inflight as Promise<T>
  }

  const promise = fetcher()
    .then((result) => {
      dataCache.set(key, {
        data: result,
        expiresAt: Date.now() + ttlMs,
      })
      return result
    })
    .finally(() => {
      inflightRequests.delete(key)
    })

  inflightRequests.set(key, promise)
  return promise
}

export function invalidateCache(prefix?: string): void {
  if (!prefix) {
    dataCache.clear()
    return
  }
  for (const key of dataCache.keys()) {
    if (key.startsWith(prefix)) {
      dataCache.delete(key)
    }
  }
}

export async function withTimeout<T>(
  promise: Promise<T>,
  fallback: T,
  timeoutMs: number = 1000
): Promise<T> {
  if (isSupabaseTemporarilyOffline()) {
    return fallback
  }

  let timer: ReturnType<typeof setTimeout> | undefined
  let timedOut = false
  try {
    const result = await Promise.race([
      promise,
      new Promise<T>((resolve) => {
        timer = setTimeout(() => {
          timedOut = true
          markSupabaseOffline()
          resolve(fallback)
        }, timeoutMs)
      }),
    ])
    return result
  } catch {
    if (!timedOut) {
      markSupabaseOffline()
    }
    return fallback
  } finally {
    if (timer) clearTimeout(timer)
  }
}
