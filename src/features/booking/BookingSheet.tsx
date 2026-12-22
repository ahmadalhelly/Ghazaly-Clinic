'use client'

import { useEffect, useRef, useState, useTransition } from 'react'

import { Button } from '@/components/ui/Button/Button'
import { Icon } from '@/components/ui/Icon'
import { Sheet } from '@/components/ui/Sheet/Sheet'

import styles from './Booking.module.css'
import { EGYPTIAN_MOBILE, toLocalMobile, type BookingResult } from './booking-schema'
import { useBooking } from './BookingProvider'
import { BranchSegment } from './BranchSegment'
import { DatePicker } from './DatePicker'
import { useBookingDraft } from './useBookingDraft'
import { formatFee } from './schedule-text'
import { submitBooking } from './submit-booking'

type Props = {
  open: boolean
  session: number
  onClose: () => void
  procedures: string[]
  procedure: string
  onProcedureChange: (value: string) => void
  whatsapp: string
}

type Errors = { name?: string; phone?: string }

const FAILURE: Record<Exclude<BookingResult, { ok: true }>['reason'], string> = {
  invalid: 'راجع البيانات وجرّب تاني.',
  date: 'الميعاد ده مبقاش متاح. اختار ميعاد تاني.',
  busy: 'اتبعت طلبات كتير في وقت قصير. جرّب كمان شوية أو كمّل على واتساب.',
  send: 'حصلت مشكلة في الإرسال. كمّل الحجز على واتساب وهنأكدلك هناك.',
}

export function BookingSheet({ open, session, onClose, procedures, procedure, onProcedureChange, whatsapp }: Props) {
  const { branch } = useBooking()
  const [date, setDate] = useState<string | undefined>()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [website, setWebsite] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [failure, setFailure] = useState<Exclude<BookingResult, { ok: true }>['reason'] | null>(null)
  const [done, setDone] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const form = useRef<HTMLFormElement>(null)
  const draft = useBookingDraft()

  // A procedure's own page asks for that procedure, which the list of specialties does not have.
  const options = !procedure || procedures.includes(procedure) ? procedures : [procedure, ...procedures]
  const soonest = branch?.openDates[0]?.iso
  const picked = branch?.openDates.find((entry) => entry.iso === date) ?? branch?.openDates[0]

  useEffect(() => {
    setDone(null)
    setFailure(null)
    setDate(undefined)
  }, [session, branch?.id])

  useEffect(() => {
    draft.track({ phone, name, branch: branch?.id, procedure })
  }, [draft, phone, name, branch?.id, procedure])

  function validate(): Errors {
    const next: Errors = {}
    if (name.trim().length < 3) next.name = 'اكتب اسمك عشان نقدر نأكد معاك.'
    if (!EGYPTIAN_MOBILE.test(toLocalMobile(phone))) next.phone = 'رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 01.'
    return next
  }

  function submit(event: React.FormEvent) {
    event.preventDefault()
    const found = validate()
    setErrors(found)
    if (found.name || found.phone) {
      form.current?.querySelector<HTMLInputElement>(found.name ? '#bkName' : '#bkPhone')?.focus()
      return
    }
    if (!branch || !picked) return
    setFailure(null)
    startTransition(async () => {
      const result = await submitBooking({
        requestId: draft.key,
        branch: branch.id,
        date: picked.iso,
        name,
        phone,
        procedure: procedure || undefined,
        website: website || undefined,
        ...draft.utm,
      })
      if (!result.ok) {
        setFailure(result.reason)
        return
      }
      setDone(`تمام يا ${name.trim().split(/\s+/)[0]}، طلب الكشف وصل: ${branch.name}، ${picked.label}، ${branch.hours}.`)
      draft.reset()
    })
  }

  const whatsappText =
    branch && picked ? `السلام عليكم، عايز أحجز كشف في ${branch.name} يوم ${picked.label}. الاسم: ${name.trim()}` : 'السلام عليكم، عايز أحجز كشف'
  const whatsappLink = `https://wa.me/${whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(whatsappText)}`

  return (
    <Sheet open={open} onClose={onClose} labelledBy="bkTitle" heading={<h2 id="bkTitle">احجز كشفك</h2>}>
      {done ? (
        <div className={styles.done}>
          <span className={styles.okMark}>
            <Icon name="check" size={26} stroke={1.6} />
          </span>
          <p className={styles.doneText}>{done}</p>
          <p className={styles.note}>فريق العيادة هيأكد معاك الميعاد على واتساب.</p>
          <Button variant="ink" label="تمام" className={styles.full} onClick={onClose} />
        </div>
      ) : (
        <form ref={form} noValidate className={styles.form} onSubmit={submit}>
          <div className={styles.field}>
            <span className={styles.label} id="bkBranchLbl">
              مكان الكشف
            </span>
            <BranchSegment labelledBy="bkBranchLbl" />
            <span className={styles.hint}>
              {branch?.daysLabel} · {branch?.hours} · {branch?.place}
            </span>
          </div>
          <DatePicker
            key={`${session}-${branch?.id}`}
            dates={branch?.openDates ?? []}
            hours={branch?.hours ?? ''}
            value={date ?? soonest}
            onChange={setDate}
          />
          <div className={styles.field} data-invalid={errors.name ? '' : undefined}>
            <label htmlFor="bkName">الاسم</label>
            <input
              id="bkName"
              name="name"
              autoComplete="name"
              placeholder="اسمك بالكامل"
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              aria-describedby="bkNameErr"
              aria-invalid={Boolean(errors.name)}
            />
            <span className={styles.error} id="bkNameErr">
              {errors.name}
            </span>
          </div>
          <div className={styles.field} data-invalid={errors.phone ? '' : undefined}>
            <label htmlFor="bkPhone">رقم الموبايل (واتساب)</label>
            <input
              id="bkPhone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              dir="ltr"
              placeholder="01xxxxxxxxx"
              maxLength={20}
              className={styles.phone}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              aria-describedby="bkPhoneErr"
              aria-invalid={Boolean(errors.phone)}
            />
            <span className={styles.error} id="bkPhoneErr">
              {errors.phone}
            </span>
          </div>
          <div className={styles.field}>
            <label htmlFor="bkProc">مهتم بإيه؟</label>
            <select id="bkProc" name="procedure" value={procedure} onChange={(e) => onProcedureChange(e.target.value)}>
              <option value="">لسه مش متأكد، محتاج استشارة</option>
              {options.map((title) => (
                <option key={title} value={title}>
                  {title}
                </option>
              ))}
            </select>
          </div>
          <div className={styles.trap} aria-hidden="true">
            <label htmlFor="bkWebsite">الموقع</label>
            <input id="bkWebsite" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
          </div>
          {branch?.consultationFee != null && (
            <div className={styles.summary}>
              <span>سعر الكشف</span>
              <span className={styles.fee}>{formatFee(branch.consultationFee)}</span>
            </div>
          )}
          {failure && (
            <div className={styles.failure} role="alert">
              <p>{FAILURE[failure]}</p>
              {failure !== 'date' && <Button variant="glass" small href={whatsappLink} label="كمّل على واتساب" />}
            </div>
          )}
          <Button
            type="submit"
            variant="book"
            label={pending ? 'بنبعت الطلب…' : 'تأكيد الحجز'}
            className={styles.full}
            disabled={pending || !picked}
          />
          <span className={styles.note}>التأكيد بيوصلك على واتساب من فريق العيادة.</span>
        </form>
      )}
    </Sheet>
  )
}
