import type { MonthNet } from '@/domain/finance'

import { monthLabel } from '../data/report-range'
import { Card } from '../ui/Card'
import { Pill } from '../ui/Status'

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 })

const dollars = (usd: number) => (usd ? `${number.format(usd)} $` : '')

function Amount({ egp, usd }: { egp: number; usd: number }) {
  return (
    <>
      {number.format(egp)} ج.م{usd ? <small className="gz-net__usd">{dollars(usd)}</small> : null}
    </>
  )
}

export function MonthlyNet({ rows, current }: { rows: MonthNet[]; current: string }) {
  if (rows.length === 0) return null
  return (
    <Card
      span={12}
      title="صافي كل شهر"
      help="زي الملخص السنوي في نوشن: الوارد من التحويلات ناقص كل المصروفات المتسجلة في الشهر، المدفوع وغير المدفوع."
    >
      <div className="gz-table-wrap">
        <table className="gz-table gz-net">
          <thead>
            <tr>
              <th>الشهر</th>
              <th>الوارد</th>
              <th>المصروف</th>
              <th>الصافي</th>
            </tr>
          </thead>
          <tbody>
            {[...rows].reverse().map((row) => {
              const credit = row.net.egp >= 0
              return (
                <tr key={row.month} aria-current={row.month === current || undefined}>
                  <td className="gz-net__month">{row.month === current ? `${monthLabel(row.month)} (الشهر ده)` : monthLabel(row.month)}</td>
                  <td className="gz-num" data-label="الوارد">
                    <Amount {...row.income} />
                  </td>
                  <td className="gz-num" data-label="المصروف">
                    <Amount {...row.spent} />
                  </td>
                  <td className="gz-num" data-label="الصافي">
                    <Pill tone={credit ? 'ok' : 'danger'}>
                      {credit ? 'دائن' : 'مدين'} {number.format(Math.abs(row.net.egp))} ج.م
                    </Pill>
                    {row.net.usd ? <small className="gz-net__usd">{dollars(row.net.usd)}</small> : null}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
