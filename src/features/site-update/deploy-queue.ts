import type { Payload } from 'payload'

import { listImageBuilds, type BuildsResult } from '@/lib/github/image-builds'
import { notifyTeam } from '@/payload/alerts/notify-team'

let agentSeenAt: Date | null = null

export const markAgentSeen = (): void => {
  agentSeenAt = new Date()
}

export const lastAgentContact = (): Date | null => agentSeenAt

export async function loadImageBuilds(payload: Payload): Promise<BuildsResult> {
  const { githubToken } = await payload.findGlobal({ slug: 'site-update', depth: 0, overrideAccess: true, context: { revealSecrets: true } })
  return listImageBuilds(githubToken)
}

export async function findOpenDeployment(payload: Payload) {
  const { docs } = await payload.find({
    collection: 'deployments',
    where: { status: { in: ['pending', 'running'] } },
    sort: 'createdAt',
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  return docs[0] ?? null
}

// A run the host never reported back on (the server rebooted mid-update) would block the queue forever.
const STALE_AFTER_MS = 20 * 60 * 1000

export async function expireStaleDeployment(payload: Payload): Promise<void> {
  const open = await findOpenDeployment(payload)
  const since = open?.startedAt ?? open?.createdAt
  if (!open || !since || Date.now() - new Date(since).getTime() < STALE_AFTER_MS) return
  await payload.update({
    collection: 'deployments',
    id: open.id,
    data: { status: 'failed', finishedAt: new Date().toISOString(), error: 'السيرفر ما ردش في الوقت المتوقع' },
    overrideAccess: true,
  })
}

export async function claimNextDeployment(payload: Payload): Promise<{ id: number; tag: string } | null> {
  markAgentSeen()
  await expireStaleDeployment(payload)
  const open = await findOpenDeployment(payload)
  if (!open || open.status !== 'pending') return null
  await payload.update({ collection: 'deployments', id: open.id, data: { status: 'running', startedAt: new Date().toISOString() }, overrideAccess: true })
  return { id: open.id, tag: open.tag }
}

export async function finishDeployment(payload: Payload, id: number, outcome: { ok: boolean; error?: string }): Promise<boolean> {
  const run = await payload.findByID({ collection: 'deployments', id, depth: 0, overrideAccess: true, disableErrors: true })
  if (!run || run.status !== 'running') return false
  await payload.update({
    collection: 'deployments',
    id,
    data: { status: outcome.ok ? 'succeeded' : 'failed', finishedAt: new Date().toISOString(), error: outcome.error },
    overrideAccess: true,
  })
  await notifyTeam(payload, 'siteUpdated', { title: outcome.ok ? 'الموقع اتحدّث' : 'تحديث الموقع فشل', link: '/admin/updates' })
  return true
}
