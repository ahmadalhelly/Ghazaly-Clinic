import { z } from 'zod'

const REPOSITORY = 'ahmadalhelly/ghazaly-clinic'
const WORKFLOW = 'images.yml'
const TIMEOUT_MS = 8_000

export const imageTag = z.string().regex(/^[0-9a-f]{40}$/)

export type BuildState = 'ready' | 'building' | 'failed'

export type ImageBuild = { sha: string; state: BuildState; title: string; notes: string[]; at: string; url: string }

export type BuildsResult = { ok: true; builds: ImageBuild[] } | { ok: false; problem: 'missing' | 'rejected' | 'unreachable' }

const runs = z.object({
  workflow_runs: z.array(
    z.object({
      head_sha: imageTag,
      status: z.string(),
      conclusion: z.string().nullable(),
      created_at: z.string(),
      html_url: z.string().url(),
      display_title: z.string().max(500).catch(''),
      head_commit: z.object({ message: z.string().max(5_000) }).nullable().catch(null),
    }),
  ),
})

function stateOf(status: string, conclusion: string | null): BuildState | null {
  if (status !== 'completed') return 'building'
  if (conclusion === 'success') return 'ready'
  if (conclusion === 'failure' || conclusion === 'timed_out') return 'failed'
  return null
}

const TRAILER = /^(co-authored-by|claude-session|signed-off-by):/i
const BULLET = /^[-•*]\s+/
const MAX_NOTES = 12

// Merges carry the change list as "- " lines in the commit body; older ones fall back to their title.
export function releaseNotes(message: string): string[] {
  const lines = message
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !TRAILER.test(line))
  const bullets = lines.filter((line) => BULLET.test(line)).map((line) => line.replace(BULLET, ''))
  if (bullets.length) return bullets.slice(0, MAX_NOTES).map((line) => line.slice(0, 200))
  const [first, ...rest] = lines
  const summary = first?.startsWith('Merge pull request') ? rest[0] : first
  return summary ? [summary.slice(0, 200)] : []
}

// The image workflow runs once per push to main and tags the image with the commit SHA,
// so a successful run is exactly the list of versions the server can pull.
export async function listImageBuilds(token: string | null | undefined): Promise<BuildsResult> {
  if (!token) return { ok: false, problem: 'missing' }
  const url = `https://api.github.com/repos/${REPOSITORY}/actions/workflows/${WORKFLOW}/runs?branch=main&event=push&per_page=20`
  try {
    const response = await fetch(url, {
      headers: { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' },
      redirect: 'error',
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (response.status === 401 || response.status === 403 || response.status === 404) return { ok: false, problem: 'rejected' }
    if (!response.ok) return { ok: false, problem: 'unreachable' }
    const parsed = runs.safeParse(await response.json())
    if (!parsed.success) return { ok: false, problem: 'unreachable' }
    const builds = parsed.data.workflow_runs.flatMap((run): ImageBuild[] => {
      const state = stateOf(run.status, run.conclusion)
      if (!state) return []
      const title = run.display_title.split('\n')[0] ?? ''
      return [{ sha: run.head_sha, state, title, notes: releaseNotes(run.head_commit?.message ?? title), at: run.created_at, url: run.html_url }]
    })
    return { ok: true, builds }
  } catch {
    return { ok: false, problem: 'unreachable' }
  }
}
