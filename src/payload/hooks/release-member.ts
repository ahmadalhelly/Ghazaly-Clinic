import type { CollectionBeforeDeleteHook } from 'payload'

// Alerts, presence, payslips and payroll seats can't exist without their member (their columns are NOT NULL),
// so the delete would fail on the database's SET NULL; they go with the account inside the same transaction.
export const releaseMember: CollectionBeforeDeleteHook = async ({ id, req }) => {
  const { payload } = req
  const member = Number(id)
  await payload.delete({ collection: 'alerts', where: { recipient: { equals: member } }, overrideAccess: true, req })
  await payload.delete({ collection: 'staff-presence', where: { member: { equals: member } }, overrideAccess: true, req })
  await payload.delete({ collection: 'payslips', where: { member: { equals: member } }, overrideAccess: true, req })

  const payroll = await payload.findGlobal({ slug: 'payroll', depth: 0, overrideAccess: true, req })
  const members = payroll.members ?? []
  const kept = members.filter((seat) => (typeof seat.user === 'object' ? seat.user?.id : seat.user) !== member)
  if (kept.length !== members.length) await payload.updateGlobal({ slug: 'payroll', data: { members: kept }, overrideAccess: true, req })
}
