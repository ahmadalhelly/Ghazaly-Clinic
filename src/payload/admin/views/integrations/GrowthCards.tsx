import type { Integration, Marketing } from '@/payload-types'

import { ConnectionTest } from '../../components/ConnectionTest'
import type { IntegrationStatus } from '../../data/integrations'
import { EditField } from '../../edit/fields'
import { IntegrationCard } from './IntegrationCard'

type Props = { status: IntegrationStatus; integrations: Integration; marketing: Marketing; admin: string }

export function GrowthCards({ status, integrations, marketing, admin }: Props) {
  return (
    <>
      <IntegrationCard
        logo="googleanalytics"
        name="Google Analytics 4"
        group="التحليلات"
        state={status.ga4}
        text="الزيارات والأحداث، وتظهر أرقامها في الرئيسية والتقارير."
        detail={marketing.ga4Id || marketing.gtmId || 'يُضاف الـ ID من صفحة التسويق والحملات'}
        action={
          <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/marketing`}>
            {status.ga4 === 'ok' ? 'عدّل' : 'اربط'}
          </a>
        }
      />

      <IntegrationCard
        logo="meta"
        name="Meta Pixel + CAPI"
        group="الإعلانات"
        state={status.meta}
        text="تتبع الحجوزات من المتصفح ومن الخادم، لتحسين أداء الحملات بناءً على الحجوزات الفعلية."
        detail={
          status.meta === 'warn'
            ? marketing.metaPixelId
              ? 'البكسل يعمل · CAPI يحتاج توكن'
              : 'التوكن موجود · رقم البكسل غير مضاف'
            : 'رقم البكسل من صفحة التسويق، والتوكن هنا'
        }
        action={<ConnectionTest service="meta" />}
      >
        <EditField
          slug="integrations"
          path="metaConversionsToken"
          kind="secret"
          label="Conversions API · Access Token"
          value={integrations.metaConversionsToken}
          dir="ltr"
        />
      </IntegrationCard>

      <IntegrationCard
        logo="tiktok"
        name="TikTok Pixel"
        group="الإعلانات"
        state={status.tiktok}
        text="تتبع حملات تيك توك بأحداث الموقع نفسها."
        detail="رقم البكسل من صفحة التسويق، والتوكن هنا"
      >
        <EditField
          slug="integrations"
          path="tiktokEventsToken"
          kind="secret"
          label="Events API · Access Token"
          value={integrations.tiktokEventsToken}
          dir="ltr"
        />
      </IntegrationCard>

      <IntegrationCard
        logo="googlemaps"
        name="Google Business"
        group="السمعة"
        state={status.googleBusiness}
        text="عرض التقييمات على الموقع، ومزامنة مواعيد عمل الفروع."
        detail="Refresh Token"
      >
        <EditField
          slug="integrations"
          path="googleBusinessToken"
          kind="secret"
          label="Refresh Token"
          value={integrations.googleBusinessToken}
          dir="ltr"
        />
      </IntegrationCard>

      <IntegrationCard
        logo="meta"
        name="Meta Ads · Lead Ads"
        group="الإعلانات"
        state="later"
        text="نتائج الحملات وتكلفة الحجز، وإضافة عملاء نماذج الإعلانات مباشرة."
        detail="بعد إطلاق الموقع"
      />
      <IntegrationCard
        logo={['facebook', 'instagram']}
        name="Facebook · Instagram"
        group="السوشيال"
        state={integrations.metaPageToken ? 'ok' : 'off'}
        text="استيراد ريلز الصفحة وحساب إنستجرام المرتبط بها مع أغلفتها، واختيار ما يُنشر على الموقع."
        detail={integrations.metaPageToken ? 'التوكن محفوظ ومشفر' : 'من Meta Business Suite · Page access token'}
        action={<ConnectionTest service="social" />}
      >
        <EditField
          slug="integrations"
          path="metaPageToken"
          kind="secret"
          label="Page Access Token"
          value={integrations.metaPageToken}
          dir="ltr"
          hint="توكن صفحة طويل المدة بصلاحيات pages_read_engagement و instagram_basic، ولعرض المشاهدات: read_insights و instagram_manage_insights."
        />
      </IntegrationCard>
      <IntegrationCard
        logo="youtube"
        name="YouTube"
        group="السوشيال"
        state="later"
        text="استيراد فيديوهات Shorts إلى قسم الريلز."
        detail="بعد إطلاق الموقع"
      />
      <IntegrationCard
        logo="googlesearchconsole"
        name="Search Console"
        group="السيو"
        state="later"
        text="كلمات البحث التي تجلب الزيارات، والصفحات التي بها مشكلات."
        detail="بعد إطلاق الموقع"
      />
    </>
  )
}
