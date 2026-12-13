import type { TaskConfig } from 'payload'

type Output = { added: number; open: number }

export const syncMetaBillingTask: TaskConfig<{ input: object; output: Output }> = {
  slug: 'syncMetaBilling',
  label: 'مقارنة شحن ميتا بالمصروفات في نوشن',
  schedule: [{ cron: '5 * * * *', queue: 'frequent' }],
  outputSchema: [
    { name: 'added', type: 'number', required: true },
    { name: 'open', type: 'number', required: true },
  ],
  // Loaded when the task runs: the Notion client can't load inside the payload CLI that reads this config for migrations.
  handler: async ({ req }) => {
    const { syncMetaBilling } = await import('@/features/finance/meta-billing')
    return { output: await syncMetaBilling(req.payload) }
  },
}
