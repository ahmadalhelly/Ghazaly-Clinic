import type { AdminViewServerProps } from 'payload'

import { can } from '../../access/permissions'
import { WritingAssistant } from '../components/WritingAssistant'
import { Card } from '../ui/Card'
import { Intro } from '../ui/Intro'
import { AdminPage, Denied } from './AdminPage'

export async function WritingView(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  if (!can(req.user, 'content')) return <Denied {...props} title="مساعد الكتابة" />

  const integrations = await req.payload.findGlobal({ slug: 'integrations', depth: 0, overrideAccess: true, req })
  const admin = req.payload.config.routes.admin

  return (
    <AdminPage {...props}>
      <Intro
        title="مساعد الكتابة"
        help="الصق أي نص من المحتوى واختار المطلوب. النتيجة اقتراح بتراجعه وتنسخه بنفسك، ومفيش حاجة بتتنشر لوحدها."
        source="Claude"
      />
      <Card>
        {integrations.anthropicApiKey ? (
          <WritingAssistant />
        ) : (
          <p className="gz-muted">
            محتاج مفتاح Claude الأول.{' '}
            {can(req.user, 'integrations') && <a href={`${admin}/integrations`}>حطه من التكاملات</a>}
          </p>
        )}
      </Card>
    </AdminPage>
  )
}
