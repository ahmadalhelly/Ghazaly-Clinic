'use server'

import { currentSession } from '../session'

export type BellAlert = { id: number; title: string; link: string | null; at: string; read: boolean }

export type BellState = { unread: number; alerts: BellAlert[] }

export async function loadBell(): Promise<BellState> {
  const { payload, user } = await currentSession()
  const [list, unread] = await Promise.all([
    payload.find({ collection: 'alerts', sort: '-createdAt', limit: 20, depth: 0, overrideAccess: false, user }),
    payload.count({ collection: 'alerts', where: { readAt: { exists: false } }, overrideAccess: false, user }),
  ])
  return {
    unread: unread.totalDocs,
    alerts: list.docs.map((alert) => ({
      id: alert.id,
      title: alert.title,
      link: alert.link?.startsWith('/admin') ? alert.link : null,
      at: alert.createdAt,
      read: Boolean(alert.readAt),
    })),
  }
}

export async function markAllRead(): Promise<BellState> {
  const { payload, user } = await currentSession()
  await payload.update({
    collection: 'alerts',
    where: { readAt: { exists: false } },
    data: { readAt: new Date().toISOString() },
    overrideAccess: false,
    user,
    context: { skipAudit: true },
  })
  return loadBell()
}
