import { spawn } from 'node:child_process'
import type { Readable } from 'node:stream'

import { childProcessEnv } from '@/lib/env'

export type BackupSource = { stream: Readable; finished: Promise<void> }

function run(command: string, args: string[], env: NodeJS.ProcessEnv): BackupSource {
  const child = spawn(command, args, { env, stdio: ['ignore', 'pipe', 'pipe'] })
  let stderr = ''
  child.stderr.on('data', (chunk: Buffer) => {
    if (stderr.length < 2_000) stderr += chunk.toString('utf8')
  })
  const finished = new Promise<void>((resolve, reject) => {
    child.on('error', reject)
    child.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`${command} exited ${code}: ${stderr.trim().slice(0, 300)}`))))
  })
  return { stream: child.stdout, finished }
}

// The password goes through PGPASSWORD so it never shows up in the process list.
export function databaseDump(databaseUrl: string): BackupSource {
  const url = new URL(databaseUrl)
  return run(
    'pg_dump',
    [
      '--format=custom',
      '--no-owner',
      '--host',
      url.hostname,
      '--port',
      url.port || '5432',
      '--username',
      decodeURIComponent(url.username),
      '--dbname',
      url.pathname.slice(1),
    ],
    childProcessEnv({ PGPASSWORD: decodeURIComponent(url.password), PGCONNECT_TIMEOUT: '10' }),
  )
}

export function mediaArchive(directory: string): BackupSource {
  return run('tar', ['-C', directory, '-czf', '-', '.'], childProcessEnv())
}
