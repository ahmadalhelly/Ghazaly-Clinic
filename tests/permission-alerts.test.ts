import { describe, expect, it } from 'vitest'

import { grantedPermissions } from '@/payload/alerts/permission-alerts'

describe('granted permissions', () => {
  it('lists only what was added', () => {
    expect(grantedPermissions(['bookings', 'content'], ['bookings', 'finance', 'content', 'performance'])).toEqual(['finance', 'performance'])
  })

  it('is empty when permissions only shrink', () => {
    expect(grantedPermissions(['bookings', 'content'], ['bookings'])).toEqual([])
  })
})
