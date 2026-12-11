import { EditField } from '../../edit/fields'
import { BRANCH_LABEL, formatDay } from '../../labels'
import { Card } from '../../ui/Card'
import { Empty, Pill, type Tone } from '../../ui/Status'
import { Titled } from '../../ui/Help'
import { type Context, NewButton, Thumb, titleOf } from './parts'

function consentState(status: string | null | undefined, expiresAt: string | null | undefined, today: string): { tone: Tone; label: string } {
  if (status !== 'granted')
    return { tone: status === 'pending' ? 'neutral' : 'danger', label: status === 'pending' ? 'مستنية موافقة' : 'الموافقة مش سارية' }
  if (expiresAt && expiresAt.slice(0, 10) <= today) return { tone: 'danger', label: 'الموافقة خلصت' }
  return { tone: 'ok', label: 'الموافقة سارية' }
}

export async function Results({ req, admin, home, today }: Context) {
  const { docs } = await req.payload.find({ collection: 'case-studies', sort: '_order', limit: 50, depth: 1, draft: true, req })
  return (
    <>
      <Card
        title="قبل وبعد"
        help="لا تُنشر أي صورة دون موافقة سارية من المريض، وتُحذف تلقائيًا عند انتهاء الموافقة."
        action={<NewButton href={`${admin}/collections/case-studies/create`} label="حالة جديدة" />}
      >
        {docs.length === 0 ? (
          <Empty title="لسه مفيش حالات" />
        ) : (
          <div className="gz-item-list">
            {docs.map((doc) => {
              const state = consentState(doc.consent?.status, doc.consent?.expiresAt, today)
              return (
                <a key={doc.id} className="gz-item" href={`${admin}/collections/case-studies/${doc.id}`}>
                  <Thumb media={doc.before} icon="image" blur />
                  <Thumb media={doc.after} icon="image" blur />
                  <div className="gz-grow">
                    <b>{titleOf(doc.procedure, 'title') || doc.label}</b>
                    <small>
                      {[
                        doc.branch && BRANCH_LABEL[doc.branch],
                        doc.consent?.expiresAt && `الموافقة لحد ${formatDay(doc.consent.expiresAt.slice(0, 10))}`,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </small>
                  </div>
                  <Pill tone={state.tone}>{state.label}</Pill>
                </a>
              )
            })}
          </div>
        )}
      </Card>
      <div className="gz-actions">
        <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/collections/case-studies?where[consent.status][equals]=pending`}>
          ابعت لينك موافقة للمريض
        </a>
      </div>
      <Card title="بوابة الموافقة على الموقع" help="النص الذي يظهر للزائر قبل عرض الصور.">
        <EditField slug="home" path="resultsGateText" kind="area" label="نص البوابة" value={home.resultsGateText} />
        <div className="gz-toggle-row">
          <span>
            <Titled help="إعداد ثابت لا يمكن إيقافه.">
              <b>تمويه الصور حتى موافقة الزائر</b>
            </Titled>
          </span>
          <Pill tone="ok">دايماً شغال</Pill>
        </div>
        <div className="gz-toggle-row">
          <span>
            <Titled help="تُحذف بيانات الموقع الجغرافي والكاميرا من كل صورة عند رفعها.">
              <b>حذف بيانات الموقع من الصور</b>
            </Titled>
          </span>
          <Pill tone="ok">دايماً شغال</Pill>
        </div>
      </Card>
    </>
  )
}
