'use server'

import { z } from 'zod'

import { pingWebhook } from '@/features/booking/n8n-client'
import { checkCloudflareToken, checkMetaPixel, checkPaymobKey, type CheckOutcome } from '@/lib/integrations/checks'
import { checkNotion } from '@/lib/notion/health'
import { forgetNotionToken } from '@/lib/notion/token'

import { requirePermission } from '../session'

export type ConnectionTest = { ok: boolean; detail: string }

const SERVICES = ['notion', 'n8n', 'cloudflare', 'paymob', 'meta'] as const
export type TestableService = (typeof SERVICES)[number]

const NOTION_PROBLEM = {
  missing: 'لسه مفيش توكن. الصقه واحفظ الأول.',
  unauthorized: 'نوشن رفض التوكن. انسخه تاني من صفحة الـ Integration.',
  unshared: 'التوكن شغال، بس جدول الحجوزات مش متشارك مع الـ Integration أو الرابط غلط. افتح الجدول في نوشن واختار Connections.',
  unreachable: 'نوشن مش بيرد دلوقتي. جرّب كمان دقيقة.',
} as const

const NAME: Record<Exclude<TestableService, 'notion'>, string> = {
  n8n: 'n8n',
  cloudflare: 'Cloudflare',
  paymob: 'Paymob',
  meta: 'Meta',
}

function fromOutcome(service: Exclude<TestableService, 'notion'>, outcome: CheckOutcome | 'missing'): ConnectionTest {
  const name = NAME[service]
  if (outcome === 'ok') return { ok: true, detail: `${name} شغال تمام` }
  if (outcome === 'missing') return { ok: false, detail: 'المفتاح لسه مش متحط. الصقه واحفظ الأول.' }
  if (outcome === 'rejected') return { ok: false, detail: `${name} رفض المفتاح. انسخه تاني واحفظ.` }
  return { ok: false, detail: `${name} مش بيرد دلوقتي. جرّب كمان دقيقة.` }
}

async function testNotion(bookingsDataSourceId: string | null | undefined): Promise<ConnectionTest> {
  forgetNotionToken()
  const health = await checkNotion(bookingsDataSourceId)
  if (health.state === 'ok') {
    return {
      ok: true,
      detail: bookingsDataSourceId ? `متصل باسم «${health.botName}» وشايف جدول الحجوزات` : `متصل باسم «${health.botName}». حط رابط جدول الحجوزات.`,
    }
  }
  return { ok: false, detail: NOTION_PROBLEM[health.state] }
}

export async function testConnection(service: TestableService): Promise<ConnectionTest> {
  const parsed = z.enum(SERVICES).safeParse(service)
  if (!parsed.success) return { ok: false, detail: 'خدمة مش معروفة' }

  const { payload } = await requirePermission('integrations')
  const reveal = { depth: 0, overrideAccess: true, context: { revealSecrets: true } } as const

  switch (parsed.data) {
    case 'notion': {
      const settings = await payload.findGlobal({ slug: 'booking-settings', depth: 0, overrideAccess: true })
      return testNotion(settings.bookingsDataSourceId)
    }
    case 'n8n':
      return fromOutcome('n8n', await pingWebhook(payload))
    case 'cloudflare': {
      const { cloudflareApiToken } = await payload.findGlobal({ slug: 'integrations', ...reveal })
      return fromOutcome('cloudflare', cloudflareApiToken ? await checkCloudflareToken(cloudflareApiToken) : 'missing')
    }
    case 'paymob': {
      const { paymobApiKey } = await payload.findGlobal({ slug: 'integrations', ...reveal })
      return fromOutcome('paymob', paymobApiKey ? await checkPaymobKey(paymobApiKey) : 'missing')
    }
    case 'meta': {
      const [{ metaConversionsToken }, { metaPixelId }] = await Promise.all([
        payload.findGlobal({ slug: 'integrations', ...reveal }),
        payload.findGlobal({ slug: 'marketing', depth: 0, overrideAccess: true }),
      ])
      return fromOutcome('meta', metaConversionsToken && metaPixelId ? await checkMetaPixel(metaPixelId.trim(), metaConversionsToken) : 'missing')
    }
  }
}
