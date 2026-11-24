import { Readable } from 'node:stream'

import { afterEach, describe, expect, it, vi } from 'vitest'

import { uploadStream } from '@/lib/google/drive'

const MiB = 1024 * 1024

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('uploadStream', () => {
  it('sends 8 MiB chunks with an open range, then a final chunk with the total', async () => {
    const ranges: string[] = []
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
      if (init.method === 'POST') return new Response(null, { status: 200, headers: { location: 'https://upload.example/session' } })
      const range = new Headers(init.headers).get('content-range') ?? ''
      ranges.push(range)
      return new Response(null, { status: range.endsWith('/*') ? 308 : 200 })
    })

    const body = Readable.from([Buffer.alloc(5 * MiB), Buffer.alloc(13 * MiB), Buffer.alloc(MiB)])
    const total = await uploadStream('token', { name: 'f', parentId: 'p', body })

    expect(total).toBe(19 * MiB)
    expect(ranges).toEqual([`bytes 0-${8 * MiB - 1}/*`, `bytes ${8 * MiB}-${16 * MiB - 1}/*`, `bytes ${16 * MiB}-${19 * MiB - 1}/${19 * MiB}`])
  })

  it('stops when Google rejects a chunk', async () => {
    vi.stubGlobal('fetch', async (_url: string, init: RequestInit) =>
      init.method === 'POST' ? new Response(null, { headers: { location: 'https://upload.example/s' } }) : new Response(null, { status: 403 }),
    )
    await expect(uploadStream('token', { name: 'f', parentId: 'p', body: Readable.from([Buffer.alloc(MiB)]) })).rejects.toThrow('403')
  })
})
