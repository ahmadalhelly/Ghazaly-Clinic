import type { AdminViewServerProps } from 'payload'

import { toCairoDate } from '@/lib/dates'

import { can } from '../../access/permissions'
import { PayrollBoard } from '../components/PayrollBoard'
import { PayrollMonthProvider } from '../components/PayrollMonth'
import { loadPayrollMonths, loadPayrollSetup } from '../data/payroll'
import { monthsEnding } from '../data/report-range'
import { Intro } from '../ui/Intro'
import { Empty } from '../ui/Status'
import { AdminPage, Denied } from './AdminPage'
import { PayrollSettings } from './payroll/PayrollSettings'

const MONTHS_SHOWN = 12

export async function PayrollView(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  if (!can(req.user, 'payroll')) return <Denied {...props} title="المرتبات والكوميشن" />

  const admin = req.payload.config.routes.admin
  const current = toCairoDate(new Date()).slice(0, 7)
  const setup = await loadPayrollSetup(req.payload)
  const [months, settings, team] = await Promise.all([
    loadPayrollMonths(req, setup, monthsEnding(current, MONTHS_SHOWN)),
    req.payload.findGlobal({ slug: 'payroll', depth: 0, req }),
    req.payload.find({ collection: 'users', limit: 200, depth: 0, sort: 'name', overrideAccess: true, select: { name: true } }),
  ])

  const splits = Object.fromEntries((months ?? []).filter((row) => row.splitOwn).map((row) => [row.month, row.split]))

  return (
    <AdminPage {...props}>
      <PayrollMonthProvider current={current} splits={splits}>
        <Intro
          title="المرتبات والكوميشن"
          help="الكوميشن بيتحسب لوحده من الحالات اللي اتعملت في شيت نوشن لكل مودريتور، حسب الشرايح اللي بتحددها تحت. إنت بس بتكتب المرتب والمكافآت."
          source={months ? 'جداول الحجوزات في نوشن' : 'في انتظار ربط نوشن'}
        />
        {months ? (
          <PayrollBoard months={months} current={current} sharedOn={setup.rules.shared} />
        ) : (
          <Empty title="تعذّر قراية الحالات من نوشن">
            {can(req.user, 'integrations') && (
              <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/integrations`}>
                ربط نوشن
              </a>
            )}
          </Empty>
        )}
        <PayrollSettings settings={settings} people={team.docs.map((user) => ({ value: user.id, label: user.name }))} />
      </PayrollMonthProvider>
    </AdminPage>
  )
}
