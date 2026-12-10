import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'

// Clean copies live inside the media volume so backups carry them, under a name no media document can match,
// which keeps them out of reach of the public file route.
const DIR = path.join(process.cwd(), 'media', '.originals')

const fileOf = (id: number) => path.join(DIR, String(Math.trunc(id)))

export async function keepOriginal(id: number, data: Buffer): Promise<void> {
  await mkdir(DIR, { recursive: true })
  await writeFile(fileOf(id), data)
}

export async function readOriginal(id: number): Promise<Buffer | null> {
  try {
    return await readFile(fileOf(id))
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
    throw error
  }
}

export async function dropOriginal(id: number): Promise<void> {
  await rm(fileOf(id), { force: true })
}
