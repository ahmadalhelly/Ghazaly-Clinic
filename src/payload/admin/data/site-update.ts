import type { Payload } from 'payload'

import { findOpenDeployment, lastAgentContact, loadImageBuilds, newerReadyBuild } from '@/features/site-update/deploy-queue'
import { getEnv } from '@/lib/env'
import type { ImageBuild } from '@/lib/github/image-builds'
import type { Deployment } from '@/payload-types'

export type SiteUpdateState = {
  current: { sha: string | null; build: ImageBuild | null }
  newest: ImageBuild | null
  /** Everything the newest ready build adds over the running one, oldest change first. */
  changes: string[]
  previous: ImageBuild | null
  building: ImageBuild | null
  failed: ImageBuild | null
  githubProblem: 'missing' | 'rejected' | 'unreachable' | null
  agentReady: boolean
  agentSeenAt: Date | null
  open: Deployment | null
  history: Deployment[]
  builds: ImageBuild[]
}

// Builds come newest first, so "newer" and "older" are just positions around the running version.
export async function loadSiteUpdate(payload: Payload): Promise<SiteUpdateState> {
  const sha = getEnv().APP_VERSION ?? null
  const [result, open, history] = await Promise.all([
    loadImageBuilds(payload),
    findOpenDeployment(payload),
    payload.find({ collection: 'deployments', sort: '-createdAt', limit: 10, depth: 1, overrideAccess: true }),
  ])
  const builds = result.ok ? result.builds : []
  const at = sha ? builds.findIndex((build) => build.sha === sha) : -1
  const newest = newerReadyBuild(builds, sha)
  const ahead = newest ? builds.slice(builds.indexOf(newest), at === -1 ? builds.indexOf(newest) + 1 : at) : []
  const changes = [
    ...new Set(
      ahead
        .filter((build) => build.state === 'ready')
        .reverse()
        .flatMap((build) => build.notes),
    ),
  ]
  const firstFinished = builds.find((build) => build.state !== 'building') ?? null

  return {
    current: { sha, build: at >= 0 ? (builds[at] ?? null) : null },
    newest,
    changes,
    previous: at >= 0 ? (builds.slice(at + 1).find((build) => build.state === 'ready') ?? null) : null,
    building: builds[0]?.state === 'building' ? builds[0] : null,
    failed: firstFinished?.state === 'failed' ? firstFinished : null,
    githubProblem: result.ok ? null : result.problem,
    agentReady: Boolean(getEnv().DEPLOY_AGENT_SECRET),
    agentSeenAt: lastAgentContact(),
    open,
    history: history.docs,
    builds,
  }
}
