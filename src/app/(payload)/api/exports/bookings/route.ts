import config from '@payload-config'
import { getPayload } from 'payload'

import { verifiedStaff } from '@/features/two-factor/two-factor-service'
import { getBookings } from '@/lib/notion/queries'
import { can } from '@/payload/access/permissions'
import { findMonth } from '@/payload/admin/data/notion'
import { ATTENDANCE_LABEL, BRANCH_LABEL, FOLLOW_UP_LABEL, OUTCOME_LABEL, PAYMENT_LABEL, SOURCE_LABEL, STATUS_LABEL } from '@/payload/admin/labels'

// Lets Excel open the Arabic text as UTF-8.
const BYTE_ORDER_MARK = '\uFEFF'
const HEADER = [
  'الاسم',
  'الموبايل',
  'الفرع',
  'تاريخ الفحص',
  'الحالة',
  'حضر الفحص',
  'تمت العملية',
  'تمت المتابعة',
  'المصدر',
  'الدولة',
  'نوع الحالة',
  'الإجراء',
  'طريقة الدفع',
  'قيمة التحويل',
  'ملاحظات',
  'سجّلها',
  'اتسجل يوم',
]

// Spreadsheet apps execute cells that start with these characters as formulas.
function cell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return `"${safe.replace(/"/g, '""')}"`
}

export async function GET(request: Request): Promise<Response> {
  const payload = await getPayload({ config })
  const user = await verifiedStaff(payload, request.headers)
  if (!can(user, 'bookings') || !can(user, 'patientData')) return new Response('Forbidden', { status: 403 })

  const month = await findMonth(payload, new URL(request.url).searchParams.get('month'))
  if (!month) return new Response('Bookings sheet not found', { status: 409 })

  const bookings = await getBookings(month.dataSourceId)
  const rows = bookings.map((booking) =>
    [
      booking.name,
      booking.phone,
      booking.branch ? BRANCH_LABEL[booking.branch] : '',
      booking.date ?? '',
      STATUS_LABEL[booking.status],
      ATTENDANCE_LABEL[booking.attendance],
      OUTCOME_LABEL[booking.outcome],
      FOLLOW_UP_LABEL[booking.followUp],
      SOURCE_LABEL[booking.source],
      booking.country ?? '',
      booking.caseType ?? '',
      booking.procedure ?? '',
      PAYMENT_LABEL[booking.payment],
      booking.transferAmount?.toString() ?? '',
      booking.notes,
      booking.registeredBy ?? '',
      booking.createdAt.slice(0, 10),
    ]
      .map(cell)
      .join(','),
  )
  payload.logger.info({ msg: 'bookings exported', user: user?.id, rows: rows.length })

  return new Response(`${BYTE_ORDER_MARK}${[HEADER.map(cell).join(','), ...rows].join('\r\n')}`, {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="bookings-${month.key}.csv"`,
      'cache-control': 'no-store',
    },
  })
}
