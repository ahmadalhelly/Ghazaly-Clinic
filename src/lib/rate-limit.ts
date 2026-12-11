type Window = { count: number; resetAt: number }

const MAX_KEYS = 10_000

// Only expired windows are dropped: clearing everything at the cap would let a flood of keys reset every limit.
function makeRoom(windows: Map<string, Window>, now: number): void {
  if (windows.size < MAX_KEYS) return
  for (const [key, window] of windows) if (window.resetAt <= now) windows.delete(key)
}

// In-memory fixed window: the site runs as a single Node process on the VPS.
// Move to Postgres or Redis before running more than one instance.
export function createRateLimiter({ limit, windowMs }: { limit: number; windowMs: number }) {
  const windows = new Map<string, Window>()

  return function consume(key: string, now = Date.now()): boolean {
    const current = windows.get(key)
    if (!current || current.resetAt <= now) {
      makeRoom(windows, now)
      windows.set(key, { count: 1, resetAt: now + windowMs })
      return true
    }
    current.count++
    return current.count <= limit
  }
}

// Counts failures only, so someone who signs in often is never slowed down.
export function createFailureLimiter({ limit, windowMs }: { limit: number; windowMs: number }) {
  const windows = new Map<string, Window>()

  return {
    blocked(key: string, now = Date.now()): boolean {
      const current = windows.get(key)
      return Boolean(current && current.resetAt > now && current.count >= limit)
    },
    failed(key: string, now = Date.now()): void {
      const current = windows.get(key)
      if (current && current.resetAt > now) {
        current.count++
        return
      }
      makeRoom(windows, now)
      windows.set(key, { count: 1, resetAt: now + windowMs })
    },
    succeeded(key: string): void {
      windows.delete(key)
    },
  }
}
