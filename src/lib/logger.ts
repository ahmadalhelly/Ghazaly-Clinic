type Level = 'info' | 'warn' | 'error'

function write(level: Level, message: string, context?: Record<string, unknown>): void {
  const line = JSON.stringify({ level, message, ...context, at: new Date().toISOString() })
  if (level === 'error') process.stderr.write(line + '\n')
  else process.stdout.write(line + '\n')
}

export const logger = {
  info: (message: string, context?: Record<string, unknown>) => write('info', message, context),
  warn: (message: string, context?: Record<string, unknown>) => write('warn', message, context),
  error: (message: string, context?: Record<string, unknown>) => write('error', message, context),
}
