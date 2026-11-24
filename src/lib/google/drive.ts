import type { Readable } from 'node:stream'

import { z } from 'zod'

const FILES_URL = 'https://www.googleapis.com/drive/v3/files'
const UPLOAD_URL = 'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable'
// Resumable uploads take chunks in multiples of 256 KiB; 8 MiB keeps memory flat on a 1 GB container.
const CHUNK_BYTES = 32 * 256 * 1024

const createdFile = z.object({ id: z.string().min(1) })

function authHeaders(accessToken: string): Record<string, string> {
  return { authorization: `Bearer ${accessToken}` }
}

export async function createFolder(accessToken: string, name: string): Promise<string> {
  const response = await fetch(FILES_URL, {
    method: 'POST',
    headers: { ...authHeaders(accessToken), 'content-type': 'application/json' },
    body: JSON.stringify({ name, mimeType: 'application/vnd.google-apps.folder' }),
    signal: AbortSignal.timeout(15_000),
  })
  if (!response.ok) throw new Error(`drive folder not created: ${response.status}`)
  return createdFile.parse(await response.json()).id
}

async function startUpload(accessToken: string, name: string, parentId: string): Promise<string> {
  const response = await fetch(UPLOAD_URL, {
    method: 'POST',
    headers: { ...authHeaders(accessToken), 'content-type': 'application/json', 'x-upload-content-type': 'application/octet-stream' },
    body: JSON.stringify({ name, parents: [parentId] }),
    signal: AbortSignal.timeout(15_000),
  })
  const session = response.headers.get('location')
  if (!response.ok || !session) throw new Error(`drive upload not started: ${response.status}`)
  return session
}

async function putChunk(accessToken: string, session: string, chunk: Buffer, offset: number, total: number | null): Promise<void> {
  const end = offset + chunk.length - 1
  const range = chunk.length === 0 ? `bytes */${total}` : `bytes ${offset}-${end}/${total ?? '*'}`
  const response = await fetch(session, {
    method: 'PUT',
    headers: { ...authHeaders(accessToken), 'content-range': range },
    body: Uint8Array.from(chunk),
    signal: AbortSignal.timeout(120_000),
  })
  const accepted = total === null ? response.status === 308 : response.ok
  if (!accepted) throw new Error(`drive chunk rejected: ${response.status}`)
}

export async function uploadStream(accessToken: string, args: { name: string; parentId: string; body: Readable }): Promise<number> {
  const session = await startUpload(accessToken, args.name, args.parentId)
  let pending = Buffer.alloc(0)
  let offset = 0

  for await (const piece of args.body) {
    pending = Buffer.concat([pending, Buffer.isBuffer(piece) ? piece : Buffer.from(piece)])
    while (pending.length >= CHUNK_BYTES) {
      await putChunk(accessToken, session, pending.subarray(0, CHUNK_BYTES), offset, null)
      offset += CHUNK_BYTES
      pending = pending.subarray(CHUNK_BYTES)
    }
  }

  const total = offset + pending.length
  await putChunk(accessToken, session, pending, offset, total)
  return total
}
