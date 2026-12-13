'use server'

import { z } from 'zod'

import { pingWebhook } from '@/features/booking/n8n-client'
import { checkClaudeKey } from '@/features/writing-assistant/assistant'
import { checkCloudflareToken, checkMetaPixel, checkPaymobKey, type CheckOutcome } from '@/lib/integrations/checks'
import { checkNotion } from '@/lib/notion/health'
import { forgetBookingMonths, listBookingMonths } from '@/lib/notion/months'
import { forgetNotionToken } from '@/lib/notion/token'
import { metaAccount, MetaRejectedError } from '@/lib/social/meta'
import { checkAdAccount } from '@/lib/social/meta-billing'
import { parseLinkedAccounts } from '@/domain/ad-billing'

import { formatMonth } from '../labels'
import { requirePermission } from '../session'

export type ConnectionTest = { ok: boolean; detail: string }

const SERVICES = ['notion', 'n8n', 'cloudflare', 'paymob', 'meta', 'social', 'metaAds', 'claude'] as const
export type TestableService = (typeof SERVICES)[number]

const NOTION_PROBLEM = {
  missing: 'لسه مفيش توكن. الصقه واحفظ الأول.',
  unauthorized: 'نوشن رفض التوكن. انسخه تاني من صفحة الـ Integration.',
  unshared: 'التوكن شغال، بس جدول من الجداول مش متشارك مع الـ Integration. افتح الصفحة في نوشن واختار Connections.',
  unreachable: 'نوشن مش بيرد دلوقتي. جرّب كمان دقيقة.',
} as const

const NAME: Record<Exclude<TestableService, 'notion' | 'social' | 'metaAds'>, string> = {
  n8n: 'n8n',
  cloudflare: 'Cloudflare',
  paymob: 'Paymob',
  meta: 'Meta',
  claude: 'Claude',
}

function fromOutcome(service: keyof typeof NAME, outcome: CheckOutcome | 'missing'): ConnectionTest {
  const name = NAME[service]
  if (outcome === 'ok') return { ok: true, detail: `${name} شغال تمام` }
  if (outcome === 'missing') return { ok: false, detail: 'المفتاح لسه مش متحط. الصقه واحفظ الأول.' }
  if (outcome === 'rejected') return { ok: false, detail: `${name} رفض المفتاح. انسخه تاني واحفظ.` }
  return { ok: false, detail: `${name} مش بيرد دلوقتي. جرّب كمان دقيقة.` }
}

const MONTHS_UNSHARED = 'التوكن شغال، بس شيتات الحجز الشهرية مش متشاركة. افتح «Booking List Sheets» في نوشن، Connections، وضيف الـ Integration.'

async function testNotion(): Promise<ConnectionTest> {
  forgetNotionToken()
  forgetBookingMonths()
  const health = await checkNotion()
  if (health.state !== 'ok') return { ok: false, detail: NOTION_PROBLEM[health.state] }
  const months = await listBookingMonths().catch(() => null)
  const latest = months?.[0]
  if (!latest) return { ok: false, detail: MONTHS_UNSHARED }
  return { ok: true, detail: `متصل باسم «${health.botName}» ولاقي ${months.length} شهر حجوزات، آخرهم ${formatMonth(latest.key)}` }
}

async function testSocial(token: string | null | undefined): Promise<ConnectionTest> {
  if (!token) return { ok: false, detail: 'لسه مفيش توكن للصفحة. الصقه واحفظ الأول.' }
  try {
    const account = await metaAccount(token)
    const instagram = account.instagramUsername ? ` وإنستجرام @${account.instagramUsername}` : ' (مفيش إنستجرام مربوط بالصفحة)'
    return { ok: true, detail: `شايف صفحة «${account.pageName}»${instagram}` }
  } catch (error) {
    if (error instanceof MetaRejectedError) return { ok: false, detail: 'فيسبوك رفض التوكن. اعمل توكن صفحة جديد.' }
    return { ok: false, detail: 'فيسبوك مش بيرد دلوقتي. جرّب كمان دقيقة.' }
  }
}

async function testMetaAds(token: string | null | undefined, lines: string | null | undefined): Promise<ConnectionTest> {
  const accounts = parseLinkedAccounts(lines ?? '')
  if (!token) return { ok: false, detail: 'لسه مفيش توكن. الصقه واحفظ الأول.' }
  if (accounts.length === 0) return { ok: false, detail: 'ضيف الحسابات الإعلانية، سطر لكل حساب: الرقم = اسمه في نوشن.' }
  const checks = await Promise.all(accounts.map((account) => checkAdAccount(token, account.accountId)))
  const refused = checks.filter((check) => check.problem === 'rejected').map((check) => check.accountId)
  if (checks.some((check) => check.problem === 'unreachable')) return { ok: false, detail: 'ميتا مش بترد دلوقتي. جرّب كمان دقيقة.' }
  if (refused.length > 0) {
    return { ok: false, detail: `ميتا رفضت ${refused.join('، ')}. اتأكد إن الحساب متضاف للـ System User وإن التوكن بصلاحية ads_read.` }
  }
  return { ok: true, detail: `شايف ${checks.length} حساب: ${checks.map((check) => check.name ?? check.accountId).join('، ')}` }
}

export async function testConnection(service: TestableService): Promise<ConnectionTest> {
  const parsed = z.enum(SERVICES).safeParse(service)
  if (!parsed.success) return { ok: false, detail: 'خدمة مش معروفة' }

  const { payload } = await requirePermission('integrations')
  const reveal = { depth: 0, overrideAccess: true, context: { revealSecrets: true } } as const

  switch (parsed.data) {
    case 'notion':
      return testNotion()
    case 'social': {
      const { metaPageToken } = await payload.findGlobal({ slug: 'integrations', ...reveal })
      return testSocial(metaPageToken)
    }
    case 'metaAds': {
      const { metaAdsToken, metaAdAccounts } = await payload.findGlobal({ slug: 'integrations', ...reveal })
      return testMetaAds(metaAdsToken, metaAdAccounts)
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
    case 'claude': {
      const { anthropicApiKey, writingModel } = await payload.findGlobal({ slug: 'integrations', ...reveal })
      return fromOutcome('claude', anthropicApiKey ? await checkClaudeKey(anthropicApiKey, writingModel ?? 'opus') : 'missing')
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
