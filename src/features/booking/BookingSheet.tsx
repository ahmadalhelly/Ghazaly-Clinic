'use client'

import { Button } from '@/components/ui/Button/Button'
import { Sheet } from '@/components/ui/Sheet/Sheet'

import styles from './Booking.module.css'
import { BookingForm } from './BookingForm'

export function BookingSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} labelledBy="bkTitle" heading={<h2 id="bkTitle">احجز كشفك</h2>}>
      <BookingForm doneAction={<Button variant="ink" label="تمام" className={styles.full} onClick={onClose} />} />
    </Sheet>
  )
}
