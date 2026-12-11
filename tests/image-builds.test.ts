import { afterEach, describe, expect, it, vi } from 'vitest'

import { listImageBuilds, releaseNotes } from '@/lib/github/image-builds'

const sha = (digit: string) => digit.repeat(40)

const run = (head: string, status: string, conclusion: string | null) => ({
  head_sha: head,
  status,
  conclusion,
  created_at: '2026-12-10T10:00:00Z',
  html_url: 'https://github.com/ahmadalhelly/ghazaly-clinic/actions/runs/1',
  display_title: 'تعديل\nتفاصيل',
})

afterEach(() => vi.unstubAllGlobals())

describe('listImageBuilds', () => {
  it('needs a token', async () => {
    expect(await listImageBuilds('')).toEqual({ ok: false, problem: 'missing' })
  })

  it('maps runs and drops cancelled ones', async () => {
    const body = { workflow_runs: [run(sha('a'), 'in_progress', null), run(sha('b'), 'completed', 'cancelled'), run(sha('c'), 'completed', 'success'), run(sha('d'), 'completed', 'failure')] }
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status: 200 })))
    const result = await listImageBuilds('github_pat_x')
    expect(result.ok && result.builds.map((build) => [build.sha[0], build.state, build.title])).toEqual([
      ['a', 'building', 'تعديل'],
      ['c', 'ready', 'تعديل'],
      ['d', 'failed', 'تعديل'],
    ])
  })

  it('reports a refused token', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 401 })))
    expect(await listImageBuilds('github_pat_x')).toEqual({ ok: false, problem: 'rejected' })
  })

  it('ignores a run whose sha is not a commit', async () => {
    const body = { workflow_runs: [run('latest', 'completed', 'success')] }
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status: 200 })))
    expect(await listImageBuilds('github_pat_x')).toEqual({ ok: false, problem: 'unreachable' })
  })
})

describe('release notes', () => {
  it('keeps the bullet lines and drops trailers', () => {
    const message = 'Merge pull request #44 from owner/branch\n\nتقارير لحظية\n\n- مقارنة أي شهرين\n* جراف واحد بعنصرين\n\nCo-Authored-By: someone <a@b.c>'
    expect(releaseNotes(message)).toEqual(['مقارنة أي شهرين', 'جراف واحد بعنصرين'])
  })

  it('falls back to the pull request title of a merge', () => {
    expect(releaseNotes('Merge pull request #44 from owner/branch\n\nصفحة 404 جديدة')).toEqual(['صفحة 404 جديدة'])
  })

  it('uses the first line of a plain commit', () => {
    expect(releaseNotes('Fix the bell on phones\n\nlonger text')).toEqual(['Fix the bell on phones'])
  })
})
