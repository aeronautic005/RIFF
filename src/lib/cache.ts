// Lightweight in-memory TTL + in-flight deduplication cache for client data fetching.
// Prevents redundant Supabase network round-trips on every sidebar route transition.

interface CacheEntry<T> {
  data: T
  expiresAt: number
}

const dataCache = new Map<string, CacheEntry<unknown>>()
const inflightRequests = new Map<string, Promise<unknown>>()

const DEFAULT_TTL_MS = 60_000 // 60 seconds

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
  timeoutMs: number = 2200
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    return await Promise.race([
      promise,
      new Promise<T>((resolve) => {
        timer = setTimeout(() => resolve(fallback), timeoutMs)
      }),
    ])
  } catch {
    return fallback
  } finally {
    if (timer) clearTimeout(timer)
  }
}
