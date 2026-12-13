import type { PayloadRequest } from 'payload'

import { can } from '../../access/permissions'
import { DEFAULT_PERIODS } from '../data/report-range'
import { EditField, EditSegment } from '../edit/fields'
import { EditScope } from '../edit/EditScope'
import { Card } from '../ui/Card'

export type Targets = {
  monthlyBookings?: number | null
  attendanceRate?: number | null
  monthlyOperations?: number | null
  monthlyBudget?: number | null
  defaultPeriod?: string | null
}

export async function loadTargets(req: PayloadRequest): Promise<Targets> {
  return req.payload.findGlobal({ slug: 'report-targets', depth: 0, req })
}

type TargetField = { path: keyof Targets; label: string; unit: string; max: number }

export function TargetsCard({ req, targets, fields }: { req: PayloadRequest; targets: Targets; fields: TargetField[] }) {
  const editable = can(req.user, 'reportsManage')
  return (
    <Card title="الأهداف الشهرية" help="تُقارن بها الأرقام في هذه الصفحة. يعدّلها المدير والمالك فقط.">
      {editable ? (
        <EditScope>
          <div className="gz-fields">
            {fields.map((field) => (
              <EditField
                key={field.path}
                slug="report-targets"
                path={field.path}
                kind="number"
                label={field.label}
                value={targets[field.path]}
                min={0}
                max={field.max}
              />
            ))}
          </div>
        </EditScope>
      ) : (
        <div className="gz-list">
          {fields.map((field) => (
            <div key={field.path} className="gz-list-row">
              <span className="gz-grow">{field.label}</span>
              <b className="gz-num">{targets[field.path] ? `${targets[field.path]?.toLocaleString('en-US')}${field.unit}` : 'غير محدد'}</b>
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}

// Only those who set the targets choose what the reports open on; everyone else just gets it.
export function DefaultPeriodCard({ req, targets }: { req: PayloadRequest; targets: Targets }) {
  if (!can(req.user, 'reportsManage')) return null
  return (
    <Card title="الفترة الافتراضية" help="التقارير المالية وتقارير الأداء بتفتح على الفترة دي لحد ما تختار غيرها من شريط المدة.">
      <EditScope>
        <div className="gz-period-default">
          <EditSegment
            slug="report-targets"
            path="defaultPeriod"
            label="الفترة الافتراضية"
            value={targets.defaultPeriod ?? '1'}
            options={DEFAULT_PERIODS.map(({ value, label }) => ({ value, label }))}
            grid
          />
        </div>
      </EditScope>
    </Card>
  )
}
