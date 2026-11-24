type Window = { count: number; resetAt: number }

// In-memory fixed window: the site runs as a single Node process on the VPS.
// Move to Postgres or Redis before running more than one instance.
export function createRateLimiter({ limit, windowMs }: { limit: number; windowMs: number }) {
  const windows = new Map<string, Window>()

  return function consume(key: string, now = Date.now()): boolean {
    const current = windows.get(key)
    if (!current || current.resetAt <= now) {
      if (windows.size > 10_000) windows.clear()
      windows.set(key, { count: 1, resetAt: now + windowMs })
      return true
    }
    current.count++
    return current.count <= limit
  }
}
