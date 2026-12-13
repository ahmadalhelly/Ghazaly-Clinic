import path from 'node:path'

import type { AdminViewServerProps } from 'payload'
import sharp from 'sharp'

import { WATERMARK_POSITION_LABEL, WATERMARK_POSITIONS, WATERMARK_TONE_LABEL, WATERMARK_TONES, type WatermarkSettings } from '@/domain/watermark'
import { restampProgress } from '@/features/watermark/restamp'
import { loadWatermark } from '@/features/watermark/settings'
import { stampImage } from '@/features/watermark/stamp'

import { can } from '../../access/permissions'
import { refreshWatermarks } from '../actions/watermark'
import { AutoRefresh } from '../components/AutoRefresh'
import { ConfirmButton } from '../components/ConfirmButton'
import { EditField, EditRange, EditSegment, EditToggle } from '../edit/fields'
import { EditScope } from '../edit/EditScope'
import { Card } from '../ui/Card'
import { Intro } from '../ui/Intro'
import { AdminPage, Denied } from './AdminPage'

const SAMPLE = path.join(process.cwd(), 'public/images/office.webp')

async function preview(settings: WatermarkSettings): Promise<string | null> {
  try {
    const sample = await sharp(SAMPLE).resize({ width: 900 }).webp({ quality: 80 }).toBuffer()
    const stamped = await stampImage(sample, { ...settings, minWidth: 0 })
    return `data:image/webp;base64,${(stamped ?? sample).toString('base64')}`
  } catch {
    return null
  }
}

const NOTICE: Record<string, string> = {
  started: 'بدأ التطبيق على الصور الحالية. سيب الصفحة مفتوحة أو ارجع لها بعد شوية.',
  busy: 'فيه تطبيق شغال دلوقتي. استنى لما يخلص.',
}

export async function WatermarkView(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  if (!can(req.user, 'appearance')) return <Denied {...props} title="العلامة المائية" />

  const [doc, settings] = await Promise.all([req.payload.findGlobal({ slug: 'watermark', depth: 0, req }), loadWatermark(req.payload)])
  const image = await preview(settings)
  const progress = restampProgress()
  const notice = NOTICE[String(props.searchParams?.refresh ?? '')]

  return (
    <AdminPage {...props}>
      <Intro
        title="العلامة المائية"
        help="لوجو العيادة بيتحط على الصور وقت رفعها، وبتفضل نسخة نضيفة من كل صورة على السيرفر، فتقدر تغيّر الإعدادات أو تشيل اللوجو في أي وقت."
      />
      <div className="gz-grid">
        <Card title="الإعدادات" span={6}>
          <EditScope>
            <EditToggle
              slug="watermark"
              path="enabled"
              label="حط اللوجو على الصور الجديدة"
              checked={doc.enabled}
              help="صور الموقع وقبل وبعد بس. ملفات موافقة المرضى ما بتتلمسش، وأي صورة تعلّم عليها «من غير علامة مائية» بتتساب."
            />
            <div className="gz-watermark-form">
              <div className="gz-field">
                <span>لون اللوجو</span>
                <EditSegment
                  slug="watermark"
                  path="tone"
                  label="لون اللوجو"
                  value={doc.tone}
                  options={WATERMARK_TONES.map((value) => ({ value, label: WATERMARK_TONE_LABEL[value] }))}
                />
              </div>
              <div className="gz-field">
                <span>المكان</span>
                <EditSegment
                  slug="watermark"
                  path="position"
                  label="المكان"
                  value={doc.position}
                  options={WATERMARK_POSITIONS.map((value) => ({ value, label: WATERMARK_POSITION_LABEL[value] }))}
                />
              </div>
              <div className="gz-fields">
                <EditRange slug="watermark" path="sizePercent" label="حجم اللوجو من الصورة" value={doc.sizePercent} min={5} max={40} unit="%" />
                <EditRange slug="watermark" path="opacityPercent" label="الوضوح" value={doc.opacityPercent} min={10} max={100} unit="%" />
                <EditRange slug="watermark" path="marginPercent" label="البعد عن الحافة" value={doc.marginPercent} min={0} max={10} unit="%" />
                <EditField
                  slug="watermark"
                  path="minWidth"
                  kind="number"
                  label="أقل عرض للصورة (بكسل)"
                  value={doc.minWidth}
                  min={0}
                  max={4000}
                  hint="الصور الأصغر من كده ما بيتحطش عليها لوجو."
                />
              </div>
            </div>
          </EditScope>
        </Card>
        <Card title="شكلها على صورة" meta="بالإعدادات المحفوظة" span={6}>
          {image ? (
            <img className="gz-watermark-preview" src={image} alt="معاينة العلامة المائية على صورة من العيادة" />
          ) : (
            <p className="gz-muted">المعاينة مش متاحة دلوقتي.</p>
          )}
        </Card>
        <Card
          id="apply"
          title="الصور اللي اترفعت قبل كده"
          help="بيطبق الإعدادات الحالية على كل صور الموقع، ولو العلامة مقفولة بيرجّع الصور نضيفة من غير لوجو."
        >
          {notice && (
            <p className="gz-notice" role="status">
              {notice}
            </p>
          )}
          {progress.running ? (
            <>
              <AutoRefresh everyMs={3_000} />
              <p className="gz-num">
                شغال: {progress.done + progress.failed} من {progress.total}
              </p>
            </>
          ) : (
            <form action={refreshWatermarks} className="gz-form">
              {progress.finishedAt && (
                <p className="gz-muted">
                  آخر مرة: اتطبق على {progress.done} صورة{progress.failed ? ` · ${progress.failed} ما اتطبقش` : ''}
                </p>
              )}
              <ConfirmButton className="gz-btn gz-btn--ghost" confirmLabel="متأكد؟ دوس تاني">
                طبّق على كل الصور
              </ConfirmButton>
            </form>
          )}
        </Card>
      </div>
    </AdminPage>
  )
}
