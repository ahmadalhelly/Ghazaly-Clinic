import config from '@payload-config'
import { getPayload } from 'payload'

import type { MaintenanceState } from './maintenance-state'

const CACHE_MS = 10_000

let cached: { state: MaintenanceState; expiresAt: number } | undefined

// The proxy asks on every page request, so the answer is held for a few seconds instead of hitting Postgres each time.
export async function getMaintenanceState(): Promise<MaintenanceState> {
  if (cached && cached.expiresAt > Date.now()) return cached.state
  const payload = await getPayload({ config })
  const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0, overrideAccess: true })
  const state: MaintenanceState = {
    enabled: settings.maintenance?.enabled ?? false,
    message: settings.maintenance?.message ?? '',
    until: settings.maintenance?.until ?? null,
    showWhatsapp: settings.maintenance?.showWhatsapp ?? true,
    whatsapp: settings.whatsapp,
  }
  cached = { state, expiresAt: Date.now() + CACHE_MS }
  return state
}
