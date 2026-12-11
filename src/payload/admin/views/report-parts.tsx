import type { PayloadRequest } from 'payload'

import { can } from '../../access/permissions'
import { EditField } from '../edit/fields'
import { EditScope } from '../edit/EditScope'
import { Card } from '../ui/Card'

export type Targets = {
  monthlyBookings?: number | null
  attendanceRate?: number | null
  monthlyOperations?: number | null
  monthlyBudget?: number | null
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
