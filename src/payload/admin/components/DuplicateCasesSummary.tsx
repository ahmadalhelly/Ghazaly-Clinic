import type { DuplicateSummary } from '../data/payroll-cases'
import { monthLabel } from '../data/report-range'
import { SOURCE_LABEL } from '../labels'
import { Card } from '../ui/Card'
import { Pill } from '../ui/Status'

type Props = { duplicates: DuplicateSummary[]; showMonth: boolean }

export function DuplicateCasesSummary({ duplicates, showMonth }: Props) {
  if (duplicates.length === 0) return null
  return (
    <Card
      title="الحالات المكررة"
      meta={`${duplicates.length} حالة`}
      help="مريض متسجل أكتر من مرة في شيت الشهر بنفس الاسم والتليفون، والعملية اتعملت. بيتحسب مرة واحدة، وطريقة حسابه في الكوميشن بتتحدد من صفحة المرتبات."
    >
      <div className="gz-list">
        {duplicates.map((duplicate) => (
          <div key={`${duplicate.month}-${duplicate.key}`} className="gz-list-row gz-duplicate">
            <div className="gz-duplicate__head">
              <b className="gz-grow">{duplicate.patient}</b>
              {showMonth && <small className="gz-muted">{monthLabel(duplicate.month)}</small>}
              <Pill tone="neutral">{duplicate.counting}</Pill>
            </div>
            <ul className="gz-duplicate__copies">
              {duplicate.copies.map((copy, index) => (
                <li key={index}>
                  <span className="gz-grow">
                    {copy.owner || 'من غير متابع'} · {SOURCE_LABEL[copy.source]}
                    {copy.done && ' · العملية اتعملت'}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Card>
  )
}
