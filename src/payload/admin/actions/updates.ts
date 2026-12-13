'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'

import { expireStaleDeployment, findOpenDeployment, loadImageBuilds } from '@/features/site-update/deploy-queue'
import { getEnv } from '@/lib/env'
import { imageTag } from '@/lib/github/image-builds'

import { requireOwner } from '../session'

const request = z.object({ kind: z.enum(['update', 'rollback']), tag: imageTag }).strict()

export async function requestDeployment(formData: FormData): Promise<void> {
  const { payload, user } = await requireOwner()
  const page = `${payload.config.routes.admin}/updates`
  const parsed = request.safeParse({ kind: formData.get('kind'), tag: formData.get('tag') })
  if (!parsed.success) redirect(`${page}?notice=invalid`)

  const { APP_VERSION, DEPLOY_AGENT_SECRET } = getEnv()
  if (!DEPLOY_AGENT_SECRET) redirect(`${page}?notice=agent`)
  if (parsed.data.tag === APP_VERSION) redirect(`${page}?notice=current`)

  await expireStaleDeployment(payload)
  if (await findOpenDeployment(payload)) redirect(`${page}?notice=busy`)

  // The browser only names a version; it must still be a finished build on GitHub right now.
  const builds = await loadImageBuilds(payload)
  const build = builds.ok ? builds.builds.find((entry) => entry.sha === parsed.data.tag && entry.state === 'ready') : undefined
  if (!build) redirect(`${page}?notice=unknown`)

  await payload.create({
    collection: 'deployments',
    data: {
      kind: parsed.data.kind,
      status: 'pending',
      tag: build.sha,
      fromTag: APP_VERSION,
      title: build.title.slice(0, 200),
      requestedBy: user?.id,
    },
    overrideAccess: true,
  })
  redirect(`${page}?notice=queued`)
}

export async function saveGithubToken(formData: FormData): Promise<void> {
  const { payload, user } = await requireOwner()
  const token = z
    .string()
    .trim()
    .regex(/^github_pat_[A-Za-z0-9_]{20,255}$/)
    .safeParse(formData.get('token'))
  const page = `${payload.config.routes.admin}/updates`
  if (!token.success) redirect(`${page}?notice=token`)
  await payload.updateGlobal({ slug: 'site-update', data: { githubToken: token.data }, overrideAccess: false, user })
  redirect(`${page}?notice=saved`)
}
