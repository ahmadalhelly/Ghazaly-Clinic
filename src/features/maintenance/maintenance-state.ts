export type MaintenanceState = {
  enabled: boolean
  message: string
  until: string | null
  showWhatsapp: boolean
  whatsapp: string
}

export function isMaintenanceActive(state: MaintenanceState, now = new Date()): boolean {
  return state.enabled && (!state.until || new Date(state.until) > now)
}
