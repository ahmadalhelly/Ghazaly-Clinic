import type { AdminViewServerProps } from 'payload'

import { toCairoDate } from '@/lib/dates'

import { can } from '../../access/permissions'
import { PerformanceBoard } from '../components/PerformanceBoard'
import { mergeCases } from '../data/cases'
import { dataOf, loadMonthsBookings } from '../data/notion'
import { loadPayrollSetup } from '../data/payroll'
import { loadCaseDecisions, resolveDuplicates, summarizeDuplicates } from '../data/payroll-cases'
import { monthStats } from '../data/performance'
import { monthsEnding, parsePeriod, WINDOW_MONTHS } from '../data/report-range'
import { Intro } from '../ui/Intro'
import { Empty } from '../ui/Status'
import { AdminPage, Denied } from './AdminPage'
import { DefaultPeriodCard, loadTargets, TargetsCard } from './report-parts'

export async function ReportsView(props: AdminViewServerProps) {
  const { req } = props.initPageResult
  if (!can(req.user, 'performance')) return <Denied {...props} title="تقارير الأداء" />

  const admin = req.payload.config.routes.admin
  const today = toCairoDate(new Date())
  const current = today.slice(0, 7)
  const window = monthsEnding(current, WINDOW_MONTHS)
  const [loaded, targets, setup, decisions] = await Promise.all([
    loadMonthsBookings(req, window),
    loadTargets(req),
    loadPayrollSetup(req.payload),
    loadCaseDecisions(req.payload, window),
  ])
  const booked = dataOf(loaded)
  const sheets = booked && mergeCases(booked)

  const intro = (
    <Intro
      title="تقارير الأداء"
      help="أداء فريق المودريشن من جداول الحجوزات الشهرية في نوشن: الحجوزات والحضور والتحويل لعمليات. زيارات الموقع لها صفحة منفصلة."
      source={loaded.state === 'ok' ? 'جداول الحجوزات في نوشن' : 'في انتظار ربط نوشن'}
    />
  )

  if (!sheets) {
    return (
      <AdminPage {...props}>
        {intro}
        <Empty title={loaded.state === 'error' ? 'تعذّر الاتصال بنوشن' : 'لا تتوفر بيانات الحجوزات حاليًا'}>
          {can(req.user, 'integrations') && (
            <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/integrations`}>
              ربط نوشن
            </a>
          )}
        </Empty>
      </AdminPage>
    )
  }

  return (
    <AdminPage {...props}>
      {intro}
      <PerformanceBoard
        stats={sheets.map((sheet) => monthStats(sheet.month, sheet.bookings, today))}
        duplicates={(booked ?? []).flatMap((sheet) =>
          summarizeDuplicates(sheet.month, resolveDuplicates(sheet.bookings, setup.members, decisions).duplicates, setup.members),
        )}
        window={window}
        current={current}
        initial={parsePeriod(props.searchParams ?? {}, window, targets.defaultPeriod)}
        targets={{
          monthlyBookings: targets.monthlyBookings ?? null,
          attendanceRate: targets.attendanceRate ?? null,
          monthlyOperations: targets.monthlyOperations ?? null,
        }}
        aside={
          <>
            <TargetsCard
              req={req}
              targets={targets}
              fields={[
                { path: 'monthlyBookings', label: 'الحجوزات شهريًا', unit: '', max: 100000 },
                { path: 'attendanceRate', label: 'نسبة الحضور', unit: '%', max: 100 },
                { path: 'monthlyOperations', label: 'العمليات شهريًا', unit: '', max: 100000 },
              ]}
            />
            <DefaultPeriodCard req={req} targets={targets} />
          </>
        }
      />
    </AdminPage>
  )
}
