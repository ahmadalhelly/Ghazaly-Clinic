'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

import type { Branch, BranchId } from '@/domain/branch'
import { sendAdEvent } from '@/lib/ad-pixel'
import { sendVisit } from '@/lib/visit-beacon'

import { BookingSheet } from './BookingSheet'

// The booking page marks its form with this id; booking buttons there lead to it instead of opening the sheet.
export const PAGE_FORM_ID = 'booking-form'

type OpenOptions = { branch?: BranchId; procedure?: string }

type BookingState = {
  branches: Branch[]
  branch: Branch | undefined
  selectBranch: (id: BranchId) => void
  procedures: string[]
  procedure: string
  setProcedure: (value: string) => void
  whatsapp: string
  /** Grows with every opening, so a form left on its last screen starts over. */
  session: number
  prefill: (options: OpenOptions) => void
  open: (options?: OpenOptions) => void
}

const BookingContext = createContext<BookingState | null>(null)

export function useBooking(): BookingState {
  const state = useContext(BookingContext)
  if (!state) throw new Error('useBooking needs BookingProvider')
  return state
}

const isBranchId = (value: string | undefined, branches: Branch[]): value is BranchId => branches.some((branch) => branch.id === value)

type Props = { branches: Branch[]; procedures: string[]; whatsapp: string; children: ReactNode }

// Any element with data-book opens the sheet, so server-rendered sections need no client code:
// data-book-branch picks the branch, data-book-procedure fills «مهتم بإيه؟».
export function BookingProvider({ branches, procedures, whatsapp, children }: Props) {
  const [branchId, setBranchId] = useState<BranchId | undefined>(branches[0]?.id)
  const [isOpen, setOpen] = useState(false)
  const [procedure, setProcedure] = useState('')
  const [session, setSession] = useState(0)

  const prefill = useCallback((options: OpenOptions) => {
    if (options.branch) setBranchId(options.branch)
    if (options.procedure !== undefined) setProcedure(options.procedure)
  }, [])

  const open = useCallback(
    (options: OpenOptions = {}) => {
      prefill(options)
      setSession((value) => value + 1)
      const pageForm = document.getElementById(PAGE_FORM_ID)
      if (pageForm) {
        document.querySelectorAll<HTMLDialogElement>('dialog[open]').forEach((dialog) => dialog.close())
        pageForm.scrollIntoView({ behavior: 'smooth', block: 'start' })
        return
      }
      setOpen(true)
      sendVisit({ kind: 'bookingOpen' })
      sendAdEvent('InitiateCheckout')
    },
    [prefill],
  )

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const trigger = (event.target as Element | null)?.closest<HTMLElement>('[data-book]')
      if (!trigger) return
      event.preventDefault()
      const { bookBranch, bookProcedure } = trigger.dataset
      open({ branch: isBranchId(bookBranch, branches) ? bookBranch : undefined, procedure: bookProcedure })
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [branches, open])

  const value = useMemo<BookingState>(
    () => ({
      branches,
      branch: branches.find((entry) => entry.id === branchId),
      selectBranch: setBranchId,
      procedures,
      procedure,
      setProcedure,
      whatsapp,
      session,
      prefill,
      open,
    }),
    [branches, branchId, procedures, procedure, whatsapp, session, prefill, open],
  )

  return (
    <BookingContext.Provider value={value}>
      {children}
      <BookingSheet open={isOpen} onClose={() => setOpen(false)} />
    </BookingContext.Provider>
  )
}
