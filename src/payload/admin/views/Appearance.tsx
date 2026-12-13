import type { AdminViewServerProps } from 'payload'

import { contrastRatio, isHexColor } from '@/lib/contrast'

import { can } from '../../access/permissions'
import { EditField, EditRange, EditSegment, EditToggle } from '../edit/fields'
import { EditScope } from '../edit/EditScope'
import { Logo } from '../shell/Brand'
import { Card } from '../ui/Card'
import { Intro } from '../ui/Intro'
import { Pill, Tag } from '../ui/Status'
import { AdminPage, Denied } from './AdminPage'

type Palette = { background?: string | null; text?: string | null; accent?: string | null }

const MODES = [
  { value: 'system', label: 'تلقائي حسب الجهاز' },
  { value: 'light', label: 'فاتح' },
  { value: 'dark', label: 'غامق' },
]

const SWATCHES = [
  { key: 'background', label: 'الخلفية' },
  { key: 'text', label: 'الكتابة' },
  { key: 'accent', label: 'لون الحجز' },
] as const

function ContrastPill({ palette, mode }: { palette: Palette | null | undefined; mode: string }) {
  if (!isHexColor(palette?.text) || !isHexColor(palette?.background)) return null
  const ratio = contrastRatio(palette.text, palette.background)
  return (
    <Pill tone={ratio >= 4.5 ? 'ok' : 'danger'}>
      تباين <span className="gz-num gz-ltr">{ratio.toFixed(1)}:1</span> في {mode}
    </Pill>
  )
}

function PaletteFields({ group, palette }: { group: 'light' | 'dark'; palette: Palette | null | undefined }) {
  return (
    <div className="gz-swatches">
      {SWATCHES.map((swatch) => (
        <div key={swatch.key} className="gz-swatch">
          <i style={{ background: palette?.[swatch.key] ?? 'transparent' }} />
          <EditField slug="appearance" path={`${group}.${swatch.key}`} label={swatch.label} value={palette?.[swatch.key]} dir="ltr" maxLength={7} />
        </div>
      ))}
    </div>
  )
}

export async function AppearanceView(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  if (!can(req.user, 'appearance')) return <Denied {...props} title="المظهر" />

  const admin = req.payload.config.routes.admin
  const canSettings = can(req.user, 'settings')
  const [appearance, site] = await Promise.all([
    req.payload.findGlobal({ slug: 'appearance', depth: 0, req }),
    req.payload.findGlobal({ slug: 'site-settings', depth: 0, req }),
  ])

  return (
    <AdminPage {...props}>
      <Intro
        title="المظهر والهوية"
        help="الألوان والخطوط وشدة الزجاج. يُفحص تباين كل لون في الوضعين قبل الحفظ. ترتيب أقسام الرئيسية موجود في «المحتوى ← أقسام وصفحات»."
      />
      <EditScope>
        <div className="gz-grid">
          <Card title="الألوان" help="لكل لون قيمة للوضع الفاتح وأخرى للوضع الداكن، بصيغة HEX مثل #D4B88C." span={7}>
            <p className="gz-muted">الوضع الفاتح</p>
            <PaletteFields group="light" palette={appearance.light} />
            <p className="gz-muted">الوضع الغامق</p>
            <PaletteFields group="dark" palette={appearance.dark} />
            <div className="gz-contrast">
              <ContrastPill palette={appearance.light} mode="الفاتح" />
              <ContrastPill palette={appearance.dark} mode="الغامق" />
            </div>
          </Card>

          <Card title="الوضع" span={5}>
            <div className="gz-field">
              <span>الوضع الافتراضي للزائر</span>
              <EditSegment slug="appearance" path="defaultMode" label="الوضع الافتراضي للزائر" value={appearance.defaultMode} options={MODES} />
            </div>
            <EditToggle
              slug="appearance"
              path="showThemeToggle"
              label="زرار القمر والشمس"
              help="يتيح للزائر التبديل بين الوضع الفاتح والداكن."
              checked={appearance.showThemeToggle}
            />
            <EditRange slug="appearance" path="glassBlur" label="شدة الزجاج (Blur)" value={appearance.glassBlur} min={8} max={32} unit="px" />
            <EditToggle
              slug="appearance"
              path="motion"
              label="الحركات"
              help="تتوقف تلقائيًا إذا فعّل الزائر خيار تقليل الحركة في جهازه."
              checked={appearance.motion}
            />
          </Card>

          <Card title="الخطوط واللوجو" span={12}>
            <div className="gz-list">
              <div className="gz-list-row">
                <span className="gz-grow">
                  <b>Alexandria</b>
                  <small>الخط العربي · الأوزان من 200 إلى 500</small>
                </span>
                <Tag>أساسي</Tag>
              </div>
              <div className="gz-list-row">
                <span className="gz-grow">
                  <b className="gz-serif">Be Natural, Be True</b>
                  <small>Bodoni Moda Italic · للشعار فقط</small>
                </span>
                <Tag>مميز</Tag>
              </div>
              <div className="gz-list-row">
                <span className="gz-thumb">
                  <Logo className="gz-logo--sm" />
                </span>
                <span className="gz-grow">
                  <b>اللوجو</b>
                  <small>نسخة بيضاء للوضع الداكن وسوداء للفاتح</small>
                </span>
                <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/globals/appearance`}>
                  غيّر
                </a>
              </div>
            </div>
            {canSettings && (
              <EditToggle
                slug="site-settings"
                path="announcement.enabled"
                label="شريط إعلان فوق الصفحة"
                help="شريط أعلى الموقع للعروض أو الإجازات. يُضبط النص والتواريخ من الإعدادات العامة."
                checked={site.announcement?.enabled}
              />
            )}
          </Card>
        </div>
      </EditScope>
    </AdminPage>
  )
}
