import type { ReactNode } from 'react'

import type { Booking } from '@/domain/booking'

import {
  ATTENDANCE_LABEL,
  BRANCH_LABEL,
  FOLLOW_UP_LABEL,
  formatDateTime,
  formatDay,
  OUTCOME_LABEL,
  PAYMENT_LABEL,
  SOURCE_LABEL,
  STATUS_LABEL,
} from '../labels'
import { Icon } from '../shell/Icon'

const money = new Intl.NumberFormat('ar-EG-u-nu-latn', { style: 'currency', currency: 'EGP', maximumFractionDigits: 0 })

const NOTION_HOSTS = new Set(['www.notion.so', 'notion.so', 'app.notion.com'])

// Only Notion's own page links are rendered as links; anything else from the sheet stays text.
function safeNotionUrl(url: string | null): string | null {
  if (!url) return null
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' && NOTION_HOSTS.has(parsed.hostname) ? parsed.href : null
  } catch {
    return null
  }
}

function safeFileUrl(url: string): string | null {
  try {
    return new URL(url).protocol === 'https:' ? url : null
  } catch {
    return null
  }
}

type Row = [label: string, value: ReactNode]

type Props = { booking: Booking; showPhone: boolean; closeHref: string; editHref: string }

export function BookingDetails({ booking, showPhone, closeHref, editHref }: Props) {
  const notionUrl = safeNotionUrl(booking.notionUrl)
  const proofs = showPhone ? booking.transferProofs.flatMap((file) => (safeFileUrl(file.url) ? [file] : [])) : []
  const rows: Row[] = [
    ['الموبايل', showPhone ? <bdi className="gz-ltr">{booking.phone || '—'}</bdi> : 'مخفي'],
    ['تاريخ الفحص', booking.date ? formatDay(booking.date) : ''],
    ['اليوم / الفرع', booking.dayLabel ?? (booking.branch ? BRANCH_LABEL[booking.branch] : '')],
    ['الفحص', booking.mode === 'online' ? 'أونلاين' : booking.mode === 'clinic' ? 'في العيادة' : ''],
    ['حالة الحجز', STATUS_LABEL[booking.status]],
    ['حضر الفحص؟', ATTENDANCE_LABEL[booking.attendance]],
    ['تمت العملية؟', OUTCOME_LABEL[booking.outcome]],
    ['تمت المتابعة؟', FOLLOW_UP_LABEL[booking.followUp]],
    ['نوع الحالة', booking.caseType ?? ''],
    ['الإجراء', booking.procedure ?? ''],
    ['المنصة', booking.source === 'unknown' ? '' : SOURCE_LABEL[booking.source]],
    ['الدولة', booking.country ?? ''],
    ['طريقة الدفع', PAYMENT_LABEL[booking.payment]],
    ['قيمة التحويل', booking.transferAmount === null ? '' : money.format(booking.transferAmount)],
    [
      'سكرين التحويل',
      proofs.length > 0 &&
        proofs.map((file) => (
          <a key={file.url} href={file.url} target="_blank" rel="noopener noreferrer">
            {file.name}
          </a>
        )),
    ],
    ['سجّله', booking.registeredBy ?? ''],
    ['تابعه (آخر تعديل)', [booking.lastEditedBy, booking.lastEditedAt && formatDateTime(booking.lastEditedAt)].filter(Boolean).join(' · ')],
    ['تاريخ التسجيل', formatDateTime(booking.createdAt)],
  ]

  return (
    <div className="gz-booking">
      <dl className="gz-props">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value || <span className="gz-muted">—</span>}</dd>
          </div>
        ))}
      </dl>
      {booking.notes && (
        <div className="gz-booking__notes">
          <b>NOTES</b>
          <p>{booking.notes}</p>
        </div>
      )}
      <div className="gz-actions">
        <a className="gz-btn gz-btn--book gz-btn--sm" href={editHref}>
          تعديل البيانات
        </a>
        {notionUrl && (
          <a className="gz-btn gz-btn--ghost gz-btn--sm" href={notionUrl} target="_blank" rel="noopener noreferrer">
            <Icon name="link" />
            افتح في نوشن
          </a>
        )}
        <a className="gz-btn gz-btn--ghost gz-btn--sm" href={closeHref}>
          قفل التفاصيل
        </a>
      </div>
    </div>
  )
}
