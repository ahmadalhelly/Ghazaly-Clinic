import type { AdminViewServerProps } from 'payload'

import { listBookingMonths } from '@/lib/notion/months'

import { can } from '../../access/permissions'
import { loadIntegrationStatus } from '../data/integrations'
import { dataOf, fromNotion } from '../data/notion'
import { EditScope } from '../edit/EditScope'
import { Intro } from '../ui/Intro'
import { AdminPage, Denied } from './AdminPage'
import { ClinicCards } from './integrations/ClinicCards'
import { GrowthCards } from './integrations/GrowthCards'
import { PlatformCards } from './integrations/PlatformCards'

export async function IntegrationsView(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  if (!can(req.user, 'integrations')) return <Denied {...props} title="التكاملات" />

  const admin = req.payload.config.routes.admin
  const [status, integrations, months, marketing] = await Promise.all([
    loadIntegrationStatus(req),
    req.payload.findGlobal({ slug: 'integrations', depth: 0, req }),
    fromNotion('booking months', listBookingMonths),
    req.payload.findGlobal({ slug: 'marketing', depth: 0, req }),
  ])
  const shared = { status, integrations, marketing, admin }

  return (
    <AdminPage {...props}>
      <Intro title="التكاملات" help="لكل منصة مرتبطة بطاقة خاصة. تُدخل المفاتيح مرة واحدة وتُحفظ مشفرة على الخادم ولا تُعرض بعد ذلك." />
      <EditScope>
        <div className="gz-int-grid">
          <ClinicCards {...shared} months={dataOf(months)} />
          <GrowthCards {...shared} />
          <PlatformCards {...shared} />
        </div>
      </EditScope>
    </AdminPage>
  )
}
