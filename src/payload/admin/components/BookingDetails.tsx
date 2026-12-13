import type { ReactNode } from 'react'

import type { Booking } from '@/domain/booking'

import { formatDateTime } from '../labels'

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

type Props = { booking: Booking; showPhone: boolean }

// What the booking form can't change: the transfer screenshots and who registered and last touched it. Shown under the form,
// which opens ready to edit as soon as a booking is picked.
export function BookingFacts({ booking, showPhone }: Props) {
  const proofs = showPhone ? booking.transferProofs.flatMap((file) => (safeFileUrl(file.url) ? [file] : [])) : []
  const rows: Row[] = [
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
    <dl className="gz-props gz-booking__facts">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value || <span className="gz-muted">—</span>}</dd>
        </div>
      ))}
    </dl>
  )
}

export function notionLink(booking: Booking): string | null {
  return safeNotionUrl(booking.notionUrl)
}
