import type { Payload } from 'payload'

import { getEnv } from '@/lib/env'
import { listImageBuilds, type BuildsResult, type ImageBuild } from '@/lib/github/image-builds'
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

// Builds come newest first; a ready one above the running version is an update the owner hasn't applied.
export function newerReadyBuild(builds: ImageBuild[], running: string | null): ImageBuild | null {
  const at = running ? builds.findIndex((build) => build.sha === running) : -1
  const newest = builds.find((build) => build.state === 'ready') ?? null
  if (!newest || newest.sha === running) return null
  return at === -1 || builds.indexOf(newest) < at ? newest : null
}

const ANNOUNCE_EVERY_MS = 10 * 60 * 1000
let announcedCheckAt = 0

// Runs from the host's once-a-minute poll, so a finished GitHub build reaches the bell without anyone opening the page.
export async function announceNewBuild(payload: Payload): Promise<void> {
  if (Date.now() - announcedCheckAt < ANNOUNCE_EVERY_MS) return
  announcedCheckAt = Date.now()
  const result = await loadImageBuilds(payload)
  if (!result.ok) return
  const build = newerReadyBuild(result.builds, getEnv().APP_VERSION ?? null)
  if (!build) return
  const link = `/admin/updates?v=${build.sha.slice(0, 12)}`
  const { totalDocs } = await payload.count({ collection: 'alerts', where: { event: { equals: 'updateReady' }, link: { equals: link } }, overrideAccess: true })
  if (totalDocs > 0) return
  const lead = build.notes[0] ?? build.title
  await notifyTeam(payload, 'updateReady', { title: lead ? `نسخة جديدة جاهزة للتحديث: ${lead}` : 'نسخة جديدة جاهزة للتحديث', link })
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
