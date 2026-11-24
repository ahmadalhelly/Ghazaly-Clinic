import { describe, expect, it } from 'vitest'

import { isMaintenanceActive, type MaintenanceState } from '@/features/maintenance/maintenance-state'

const state = (overrides: Partial<MaintenanceState>): MaintenanceState => ({
  enabled: true,
  message: '',
  until: null,
  showWhatsapp: true,
  whatsapp: '+201044378856',
  ...overrides,
})

const now = new Date('2026-11-24T10:00:00Z')

describe('isMaintenanceActive', () => {
  it('stays on until switched off when no end time is set', () => {
    expect(isMaintenanceActive(state({}), now)).toBe(true)
    expect(isMaintenanceActive(state({ enabled: false }), now)).toBe(false)
  })

  it('switches itself off after the end time', () => {
    expect(isMaintenanceActive(state({ until: '2026-11-24T12:00:00Z' }), now)).toBe(true)
    expect(isMaintenanceActive(state({ until: '2026-11-24T09:00:00Z' }), now)).toBe(false)
  })
})
