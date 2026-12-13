import type { AdminViewServerProps } from 'payload'

import { can } from '../../access/permissions'
import { EditList } from '../edit/EditList'
import { EditField, EditToggle } from '../edit/fields'
import { EditScope } from '../edit/EditScope'
import { Card } from '../ui/Card'
import { Intro } from '../ui/Intro'
import { Empty } from '../ui/Status'
import { AdminPage, Denied } from './AdminPage'

export async function NoorView(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  if (!can(req.user, 'noor')) return <Denied {...props} title="نور" />

  const admin = req.payload.config.routes.admin
  const noor = await req.payload.findGlobal({ slug: 'noor', depth: 0, locale: 'ar', req })
  const slug = 'noor'

  return (
    <AdminPage {...props}>
      <Intro title="نور" help="المساعدة الذكية على الموقع وواتساب. تعتمد على المعرفة والمواعيد نفسها من Notion، فأي تعديل هنا يصل إلى القناتين." />
      <EditScope>
        <div className="gz-grid">
          <Card title="الإعدادات" span={6}>
            <EditToggle
              slug={slug}
              path="enabledOnSite"
              label="نور على الموقع"
              help="زر «عندك سؤال؟» في جميع صفحات الموقع."
              checked={noor.enabledOnSite}
            />
            <EditToggle slug={slug} path="canBook" label="نور تحجز مباشرة" help="تعرض أقرب موعد متاح وتسجّل الحجز مباشرة." checked={noor.canBook} />
            <EditToggle
              slug={slug}
              path="canQuotePrices"
              label="نور تقول أسعار تقريبية"
              help="لا تُذكر الأسعار قبل الكشف، وفق سياسة العيادة."
              checked={noor.canQuotePrices}
            />
            <div className="gz-fields">
              <EditField slug={slug} path="greeting" kind="area" label="رسالة الترحيب" value={noor.greeting} />
              <EditField slug={slug} path="consentText" kind="area" label="نص شاشة الموافقة" value={noor.consentText} />
            </div>
          </Card>

          <Card title="آخر محادثة" meta="من الموقع وواتساب" span={6}>
            <Empty title="المحادثات بتتسجل في n8n">
              سجل محادثات نور هيظهر هنا لما نوصّله باللوحة في المرحلة التانية.
              <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/integrations`}>
                حالة ربط n8n
              </a>
            </Empty>
            <div className="gz-actions">
              <button type="button" className="gz-btn gz-btn--ink gz-btn--sm" disabled title="المرحلة 2">
                حوّلها لعميل في الـ CRM
              </button>
              <button type="button" className="gz-btn gz-btn--ghost gz-btn--sm" disabled title="المرحلة 2">
                الرد كان كويس
              </button>
              <button type="button" className="gz-btn gz-btn--ghost gz-btn--sm" disabled title="المرحلة 2">
                محتاج تعديل
              </button>
            </div>
          </Card>

          <Card title="الأسئلة المقترحة للزائر" help="تظهر أزرارًا فوق خانة الكتابة. اسحب لتغيير الترتيب." span={6}>
            <EditList
              slug={slug}
              path="suggestedQuestions"
              rows={(noor.suggestedQuestions ?? []).map((row) => ({ id: row.id, question: row.question }))}
              columns={[{ name: 'question', kind: 'text', label: 'السؤال' }]}
              blank={{ question: '' }}
              addLabel="سؤال جديد"
            />
          </Card>

          <Card title="تحويل لموظف" help="الحالات التي تحوّل فيها نور المحادثة إلى فريق الاستقبال." span={6}>
            <EditToggle slug={slug} path="handoff.onFinalPrice" label="المريض يطلب سعر نهائي" checked={noor.handoff?.onFinalPrice} />
            <EditToggle slug={slug} path="handoff.onComplaint" label="شكوى أو كلمة زعل" checked={noor.handoff?.onComplaint} />
            <EditToggle
              slug={slug}
              path="handoff.onPostOpQuestion"
              label="سؤال طبي بعد العملية"
              help="يُرسل إلى الطبيب على تليجرام."
              checked={noor.handoff?.onPostOpQuestion}
            />
          </Card>
        </div>
      </EditScope>
    </AdminPage>
  )
}
