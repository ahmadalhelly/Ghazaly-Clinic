import type { TaskConfig } from 'payload'

const DAY = 24 * 60 * 60 * 1000

const before = (days: number) => new Date(Date.now() - days * DAY).toISOString()

type Output = { removed: number }

export const pruneLogs: TaskConfig<{ input: object; output: Output }> = {
  slug: 'pruneLogs',
  label: 'تنظيف السجلات القديمة',
  schedule: [{ cron: '30 3 * * *', queue: 'daily' }],
  outputSchema: [{ name: 'removed', type: 'number', required: true }],
  handler: async ({ req }) => {
    const { payload } = req
    const batches = await Promise.all([
      payload.delete({ collection: 'alerts', where: { createdAt: { less_than: before(60) } }, overrideAccess: true, req }),
      payload.delete({ collection: 'login-events', where: { createdAt: { less_than: before(180) } }, overrideAccess: true, req }),
      payload.delete({ collection: 'audit-entries', where: { createdAt: { less_than: before(365) } }, overrideAccess: true, req }),
    ])
    return { output: { removed: batches.reduce((sum, batch) => sum + batch.docs.length, 0) } }
  },
}
