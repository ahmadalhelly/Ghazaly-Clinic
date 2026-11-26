import config from '@payload-config'
import { getPayload } from 'payload'

import { getBookings } from '@/lib/notion/queries'
import { can } from '@/payload/access/permissions'
import { BRANCH_LABEL, SOURCE_LABEL, STATUS_LABEL } from '@/payload/admin/labels'

// Lets Excel open the Arabic text as UTF-8.
const BYTE_ORDER_MARK = '\uFEFF'
const HEADER = ['الاسم', 'الموبايل', 'الفرع', 'تاريخ الفحص', 'الحالة', 'المصدر', 'نوع الحالة', 'اتسجل يوم']

// Spreadsheet apps execute cells that start with these characters as formulas.
function cell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return `"${safe.replace(/"/g, '""')}"`
}

export async function GET(request: Request): Promise<Response> {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  if (!can(user, 'bookings') || !can(user, 'patientData')) return new Response('Forbidden', { status: 403 })

  const settings = await payload.findGlobal({ slug: 'booking-settings', depth: 0, overrideAccess: true })
  if (!settings.bookingsDataSourceId) return new Response('Bookings sheet not set', { status: 409 })

  const bookings = await getBookings(settings.bookingsDataSourceId)
  const rows = bookings.map((booking) =>
    [
      booking.name,
      booking.phone,
      booking.branch ? BRANCH_LABEL[booking.branch] : '',
      booking.date ?? '',
      STATUS_LABEL[booking.status],
      SOURCE_LABEL[booking.source],
      booking.caseType ?? '',
      booking.createdAt.slice(0, 10),
    ]
      .map(cell)
      .join(','),
  )
  payload.logger.info({ msg: 'bookings exported', user: user?.id, rows: rows.length })

  return new Response(`${BYTE_ORDER_MARK}${[HEADER.map(cell).join(','), ...rows].join('\r\n')}`, {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="bookings-${new Date().toISOString().slice(0, 10)}.csv"`,
      'cache-control': 'no-store',
    },
  })
}
