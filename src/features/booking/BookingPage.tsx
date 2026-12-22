'use client'

import { useEffect } from 'react'

import { Button } from '@/components/ui/Button/Button'
import { Photo } from '@/components/ui/Photo/Photo'
import type { BranchId } from '@/domain/branch'
import { sendVisit } from '@/lib/visit-beacon'

import styles from './BookingPage.module.css'
import { BookingForm } from './BookingForm'
import { PAGE_FORM_ID, useBooking } from './BookingProvider'

const STEPS = [
  { title: 'اختار المكان والميعاد', text: 'المواعيد حسب أيام الدكتور في كل فرع.' },
  { title: 'سيب اسمك ورقمك', text: 'رقم عليه واتساب، عشان التأكيد بيوصلك عليه.' },
  { title: 'استنى التأكيد', text: 'فريق العيادة بيأكد معاك الميعاد على واتساب.' },
]

type Props = { initialBranch?: BranchId; initialProcedure?: string }

export function BookingPage({ initialBranch, initialProcedure }: Props) {
  const { branch, prefill } = useBooking()

  useEffect(() => {
    prefill({ branch: initialBranch, procedure: initialProcedure })
  }, [prefill, initialBranch, initialProcedure])

  useEffect(() => sendVisit({ kind: 'bookingOpen' }), [])

  return (
    <div className={`wrap ${styles.page}`}>
      <header className={styles.head}>
        <h1>احجز كشفك.</h1>
        <p>اختار المكان والميعاد، والتأكيد بيوصلك على واتساب.</p>
      </header>
      <section id={PAGE_FORM_ID} className={`glass ${styles.form}`} aria-label="بيانات الحجز">
        <BookingForm doneAction={<Button variant="ink" label="رجوع للرئيسية" href="/" />} />
      </section>
      <div className={styles.side}>
        <ol className={styles.steps}>
          {STEPS.map((step) => (
            <li key={step.title}>
              <b>{step.title}</b>
              <span>{step.text}</span>
            </li>
          ))}
        </ol>
        {branch && (
          <div className={`glass ${styles.place}`}>
            <span className={styles.photo}>
              <Photo picture={branch.photo} sizes="120px" className={styles.media} decorative />
            </span>
            <div>
              <b>{branch.name}</b>
              <p>{branch.address || branch.place}</p>
              {branch.mapUrl && <Button variant="glass" small href={branch.mapUrl} label="الاتجاهات" />}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
