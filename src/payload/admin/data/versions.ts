import type { PayloadRequest } from 'payload'

import type { Permission } from '@/domain/permission'

import { can } from '../../access/permissions'

const TRACKED = [
  { slug: 'home', label: 'الصفحة الرئيسية', permission: 'content' },
  { slug: 'noor', label: 'نور', permission: 'noor' },
  { slug: 'appearance', label: 'المظهر', permission: 'appearance' },
  { slug: 'marketing', label: 'التسويق', permission: 'marketing' },
  { slug: 'notifications', label: 'الإشعارات والرسائل', permission: 'notifications' },
  { slug: 'site-settings', label: 'الإعدادات العامة', permission: 'settings' },
  { slug: 'booking-settings', label: 'إعدادات الحجز', permission: 'schedule' },
] as const satisfies readonly { slug: string; label: string; permission: Permission }[]

export type VersionEntry = { id: string; slug: (typeof TRACKED)[number]['slug']; label: string; at: string; current: boolean }

export async function loadRecentVersions(req: PayloadRequest, limit = 8): Promise<VersionEntry[]> {
  const visible = TRACKED.filter((item) => can(req.user, item.permission))
  const lists = await Promise.all(
    visible.map(async (item) => {
      const { docs } = await req.payload.findGlobalVersions({
        slug: item.slug,
        sort: '-updatedAt',
        limit: limit + 1,
        depth: 0,
        overrideAccess: false,
        user: req.user,
        req,
      })
      return docs
        .filter((doc) => !('autosave' in doc && doc.autosave))
        .map((doc, index) => ({ id: String(doc.id), slug: item.slug, label: item.label, at: doc.updatedAt, current: index === 0 }))
    }),
  )
  return lists
    .flat()
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, limit)
}
