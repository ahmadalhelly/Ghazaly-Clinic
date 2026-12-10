'use server'

import { redirect } from 'next/navigation'

import { restampAll } from '@/features/watermark/restamp'

import { requirePermission } from '../session'

export async function refreshWatermarks(): Promise<void> {
  const { payload } = await requirePermission('appearance')
  const started = await restampAll(payload)
  redirect(`${payload.config.routes.admin}/watermark?refresh=${started ? 'started' : 'busy'}#apply`)
}
