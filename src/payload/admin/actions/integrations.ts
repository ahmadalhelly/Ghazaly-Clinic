'use server'

import { checkNotion } from '@/lib/notion/health'

import { forgetNotionToken } from '../../integrations/notion-token-cache'
import { requirePermission } from '../session'

export type ConnectionTest = { ok: boolean; detail: string }

const PROBLEM = {
  missing: 'لسه مفيش توكن. الصقه واحفظ الأول.',
  unauthorized: 'نوشن رفض التوكن. انسخه تاني من صفحة الـ Integration.',
  unshared: 'التوكن شغال، بس شيت الحجوزات مش متشارك مع الـ Integration. افتحه في نوشن واختار Connections.',
  unreachable: 'نوشن مش بيرد دلوقتي. جرّب كمان دقيقة.',
} as const

export async function testNotionConnection(): Promise<ConnectionTest> {
  const { payload } = await requirePermission('integrations')
  forgetNotionToken()
  const settings = await payload.findGlobal({ slug: 'booking-settings', depth: 0, overrideAccess: true })
  const health = await checkNotion(settings.bookingsDataSourceId)
  if (health.state === 'ok') return { ok: true, detail: `متصل باسم «${health.botName}» وشايف شيت الحجوزات` }
  return { ok: false, detail: PROBLEM[health.state] }
}
