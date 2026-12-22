import { describe, expect, it } from 'vitest'

import { accessEnded, cappedAccess, outlives } from '@/domain/temporary-access'
import { can, isStaff } from '@/payload/access/permissions'
import { formatAccessEnd } from '@/payload/admin/labels'
import { wantsAlert } from '@/payload/alerts/notify-team'

const PAST = '2020-01-01T00:00:00.000Z'
const SOON = '2099-01-01T00:00:00.000Z'
const LATER = '2099-02-01T00:00:00.000Z'

type Staff = Parameters<typeof can>[0]

const staff = (fields: Record<string, unknown>) => ({ collection: 'users', id: 2, role: { permissions: ['team'] }, ...fields }) as unknown as Staff

describe('temporary access', () => {
  it('ends on time, and never for an owner', () => {
    expect(accessEnded({ accessUntil: null })).toBe(false)
    expect(accessEnded({ accessUntil: SOON })).toBe(false)
    expect(accessEnded({ accessUntil: PAST })).toBe(true)
    expect(accessEnded({ accessUntil: PAST, isOwner: true })).toBe(false)
  })

  it('takes every permission away once the time is up, even on an open session', () => {
    expect(can(staff({ accessUntil: SOON }), 'team')).toBe(true)
    expect(can(staff({ accessUntil: PAST }), 'team')).toBe(false)
    expect(isStaff({ req: { user: staff({ accessUntil: PAST }) } } as unknown as Parameters<typeof isStaff>[0])).toBe(false)
  })

  it('stops alerts for an ended account', () => {
    const member = { id: 3, role: { permissions: ['bookings' as const] } }
    expect(wantsAlert({ ...member, accessUntil: SOON }, 'bookingRequested')).toBe(true)
    expect(wantsAlert({ ...member, accessUntil: PAST }, 'bookingRequested')).toBe(false)
  })

  it('keeps a temporary manager from giving access longer than their own', () => {
    const temporary = { accessUntil: SOON }
    expect(cappedAccess(null, temporary)).toBe(SOON)
    expect(cappedAccess(LATER, temporary)).toBe(SOON)
    expect(cappedAccess(PAST, temporary)).toBe(PAST)
    expect(cappedAccess(null, { accessUntil: null })).toBeNull()
    expect(cappedAccess(LATER, { accessUntil: SOON, isOwner: true })).toBe(LATER)
  })

  it('knows which accounts outlast a temporary manager', () => {
    const temporary = { accessUntil: SOON }
    expect(outlives({ accessUntil: null }, temporary)).toBe(true)
    expect(outlives({ accessUntil: LATER }, temporary)).toBe(true)
    expect(outlives({ accessUntil: '2099-01-01T00:00:00Z' }, temporary)).toBe(false)
    expect(outlives({ accessUntil: null }, { accessUntil: null })).toBe(false)
  })

  it('names the last working day when access ends at midnight in Cairo', () => {
    expect(formatAccessEnd('2026-12-25T22:00:00.000Z')).toBe('آخر يوم الجمعة، 25 ديسمبر')
    expect(formatAccessEnd('2026-12-25T13:00:00.000Z')).toContain('لحد الجمعة، 25 ديسمبر')
  })
})
