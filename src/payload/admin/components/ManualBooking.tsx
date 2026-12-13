'use client'

import { useActionState, useEffect, useRef, useState, useTransition } from 'react'

import type { BookingChoices } from '@/domain/booking'

import { checkPatient, createManualBooking, type BookingFormState, type PatientCheck, type PatientFill } from '../actions/bookings'
import { Icon } from '../shell/Icon'
import { Titled } from '../ui/Help'
import { DayPicker } from './DayPicker'
import { Amount, asOptions, Choice, Notes, type Option } from './booking-fields'

type Branch = { id: 'tanta' | 'tagamoa' | 'online'; label: string; open: string[]; closed: Record<string, string> }

type Props = {
  branches: Branch[]
  sources: Option[]
  payments: Option[]
  choices: BookingChoices
  range: { first: string; last: string }
  scheduleError: boolean
  openOnLoad?: boolean
  connected: boolean
  integrationsHref: string
}

export function ManualBooking({
  branches,
  sources,
  payments,
  choices,
  range,
  scheduleError,
  openOnLoad = false,
  connected,
  integrationsHref,
}: Props) {
  const [open, setOpen] = useState(openOnLoad)
  const [branchId, setBranchId] = useState(branches[0]?.id)
  const [state, action, pending] = useActionState<BookingFormState, FormData>(createManualBooking, null)
  const branch = branches.find((item) => item.id === branchId)
  const [found, setFound] = useState<PatientCheck>(null)
  const [checking, startCheck] = useTransition()
  const nameRef = useRef<HTMLInputElement>(null)
  const phoneRef = useRef<HTMLInputElement>(null)

  const refill = (fill: PatientFill) => {
    const form = nameRef.current?.form
    if (!form) return
    for (const [field, value] of Object.entries(fill)) {
      const control = form.elements.namedItem(field)
      if ((control instanceof HTMLInputElement || control instanceof HTMLSelectElement) && value) control.value = value
    }
    setFound(null)
  }

  const check = () => {
    const phone = phoneRef.current?.value ?? ''
    const name = nameRef.current?.value ?? ''
    if (phone.replace(/\D/g, '').length < 7 && name.trim().split(/\s+/).length < 2) return setFound(null)
    startCheck(async () => setFound(await checkPatient({ phone, name })))
  }

  useEffect(() => {
    if (state?.ok) setOpen(false)
  }, [state])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <>
      <button type="button" className="gz-btn gz-btn--book" onClick={() => setOpen(true)}>
        <Icon name="plus" />
        حجز يدوي
      </button>
      {state?.ok && !open && (
        <div className="gz-toast gz-glass" role="status">
          <Icon name="check" />
          <span>الحجز اتسجل في نوشن</span>
        </div>
      )}
      {open && (
        <div className="gz-sheet-wrap" onClick={(event) => event.target === event.currentTarget && setOpen(false)}>
          <form className="gz-sheet gz-sheet--wide" action={action} role="dialog" aria-modal="true" aria-labelledby="manual-booking-title">
            <div className="gz-sheet-head">
              <h3 id="manual-booking-title">حجز يدوي</h3>
              <button type="button" className="gz-icon-btn" aria-label="اقفل" onClick={() => setOpen(false)}>
                <Icon name="x" />
              </button>
            </div>
            {!connected && (
              <p className="gz-alert" data-tone="info" role="note">
                <Icon name="alert" />
                <span>
                  <b>الحجز بيتسجل في شيت الشهر على نوشن</b>
                  <small>
                    اربط نوشن وحط رابط جدول الحجوزات من <a href={integrationsHref}>التكاملات</a> الأول.
                  </small>
                </span>
              </p>
            )}
            <div className="gz-fields">
              <label className="gz-field">
                <span>الاسم</span>
                <input ref={nameRef} name="name" required minLength={2} maxLength={80} autoComplete="off" onBlur={check} />
              </label>
              <label className="gz-field">
                <span>الموبايل</span>
                <input ref={phoneRef} name="phone" required dir="ltr" inputMode="tel" pattern="\+?[0-9 ]{8,18}" autoComplete="off" onBlur={check} />
              </label>
            </div>
            {found && (
              <p className="gz-alert" data-tone={found.blocked ? 'danger' : 'info'} role="status">
                <Icon name="alert" />
                <span>
                  <b>{found.text}</b>
                  <small>
                    {found.blocked && 'مينفعش يتسجل تاني في نفس الشهر. '}
                    {found.fill ? (
                      <button type="button" className="gz-link-btn" onClick={() => found.fill && refill(found.fill)}>
                        إعادة تسجيل؟ هات بياناته
                      </button>
                    ) : (
                      <a href={found.editHref}>عاوز تحدّث التسجيل؟</a>
                    )}
                  </small>
                </span>
              </p>
            )}
            <input type="hidden" name="branch" value={branchId} />
            <div className="gz-seg" role="group" aria-label="الفرع">
              {branches.map((item) => (
                <button key={item.id} type="button" aria-pressed={item.id === branchId} onClick={() => setBranchId(item.id)}>
                  {item.label}
                </button>
              ))}
            </div>
            {scheduleError ? (
              <p className="gz-alert" data-tone="danger" role="alert">
                <Icon name="alert" />
                <span>
                  <b>تعذّر تحميل مواعيد الفروع من Notion</b>
                </span>
              </p>
            ) : (
              <DayPicker key={branchId} name="date" open={branch?.open ?? []} closed={branch?.closed ?? {}} first={range.first} last={range.last} />
            )}
            <div className="gz-fields">
              <Choice name="caseType" label="نوع الحالة" options={asOptions(choices.caseTypes)} />
              <Choice name="procedure" label="الإجراء" options={asOptions(choices.procedures)} />
              <Choice name="source" label="المنصة" options={sources} defaultValue="callCenter" blank={null} />
              <Choice
                name="country"
                label="الدولة"
                options={asOptions(choices.countries)}
                defaultValue={choices.countries.includes('مصر') ? 'مصر' : ''}
              />
              <Choice name="payment" label="طريقة الدفع" options={payments} defaultValue="unknown" blank={null} />
              <Amount />
            </div>
            <Notes />
            <label className="gz-toggle-row">
              <span>
                <Titled help="تُرسل رسالة بقالب «تأكيد الحجز».">
                  <b>تأكيد الحجز وإرسال رسالة واتساب للمريض</b>
                </Titled>
              </span>
              <input type="checkbox" name="notify" defaultChecked className="gz-check" />
            </label>
            {state?.error && (
              <p className="gz-alert" data-tone="danger" role="alert">
                <Icon name="alert" />
                <span>
                  <b>{state.error}</b>
                </span>
              </p>
            )}
            <button
              type="submit"
              className="gz-btn gz-btn--book"
              disabled={pending || checking || found?.blocked || !connected || !branch?.open.length}
            >
              {pending ? 'بيتسجل…' : 'سجّل الحجز'}
            </button>
          </form>
        </div>
      )}
    </>
  )
}
