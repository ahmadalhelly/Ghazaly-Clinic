import type { Integration, Marketing } from '@/payload-types'

import { ConnectionTest } from '../../components/ConnectionTest'
import type { IntegrationStatus } from '../../data/integrations'
import { EditField, EditToggle } from '../../edit/fields'
import { IntegrationCard, type State } from './IntegrationCard'

function metaAdsState(integrations: Integration): State {
  const token = Boolean(integrations.metaAdsToken)
  const accounts = Boolean(integrations.metaAdAccounts?.trim())
  return token && accounts ? 'ok' : token || accounts ? 'warn' : 'off'
}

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
        detail={status.ga4 === 'off' ? 'يُضاف الـ ID من صفحة التسويق والحملات' : 'الـ ID محفوظ، والكود لم يُركَّب على الموقع بعد'}
        action={
          <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/marketing`}>
            {status.ga4 === 'off' ? 'اربط' : 'عدّل'}
          </a>
        }
      />

      <IntegrationCard
        logo="meta"
        name="Meta Pixel + CAPI"
        group="الإعلانات"
        state={status.meta}
        text="تتبع الزيارات والحجوزات من المتصفح، والحجز من الخادم أيضًا. لا يُرسل اسم العملية ولا أي بيانات للمريض."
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
        detail={status.tiktok === 'off' ? 'رقم البكسل من صفحة التسويق، والتوكن هنا' : 'البيانات محفوظة، والكود لم يُركَّب على الموقع بعد'}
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
        name="Meta Ads · الحسابات الإعلانية"
        group="الإعلانات"
        state={metaAdsState(integrations)}
        text="الشحن والمدفوع بكارت بنكي من الحسابات الإعلانية، ومقارنتها بشيت المصروفات في نوشن في صفحة التقارير المالية."
        detail={integrations.metaAdsToken ? 'التوكن محفوظ ومشفر' : 'من Business Settings · System User بصلاحية ads_read'}
        action={<ConnectionTest service="metaAds" />}
      >
        <EditField
          slug="integrations"
          path="metaAdsToken"
          kind="secret"
          label="System User · Access Token"
          value={integrations.metaAdsToken}
          dir="ltr"
        />
        <EditField
          slug="integrations"
          path="metaAdAccounts"
          kind="area"
          label="الحسابات المربوطة"
          value={integrations.metaAdAccounts}
          dir="ltr"
          placeholder={'1348267979391371 = Ghazaly Clinic EGP2\n2390259507790144 = Ghazaly Clinic EGP\n835702218351153 = EGP ACC'}
          hint="سطر لكل حساب: رقم الحساب الإعلاني = اسمه في عمود @ في نوشن."
        />
        <EditToggle
          slug="integrations"
          path="metaAutoAdd"
          label="ضيف الشحن والمدفوع بكارت بنكي الناقص في نوشن لوحده"
          checked={integrations.metaAutoAdd}
          help="سيبها مقفولة لحد ما تراجع الفروقات في صفحة التقارير المالية أول مرة."
        />
      </IntegrationCard>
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
