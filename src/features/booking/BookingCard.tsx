'use client'

import { Button } from '@/components/ui/Button/Button'

import styles from './Booking.module.css'
import { useBooking } from './BookingProvider'
import { BranchSegment } from './BranchSegment'
import { formatFee } from './schedule-text'

export function BookingCard() {
  const { branch, open } = useBooking()
  const soonest = branch?.openDates[0]
  return (
    <div className={`${styles.card} glass-strong`} role="group" aria-label="احجز كشفك">
      <div className={styles.cardRow}>
        <b>احجز كشفك</b>
        {branch?.consultationFee != null && <span>سعر الكشف {formatFee(branch.consultationFee)}</span>}
      </div>
      <BranchSegment label="مكان الكشف" />
      <div className={styles.cardMeta}>
        <strong>
          {branch?.daysLabel} · {branch?.hours}
        </strong>
        <small>{soonest ? `أقرب موعد: ${soonest.label}` : 'مفيش مواعيد متاحة الأيام الجاية، كلمنا على واتساب'}</small>
      </div>
      <Button variant="book" label="أكمل الحجز" className={styles.cardButton} onClick={() => open()} />
    </div>
  )
}
