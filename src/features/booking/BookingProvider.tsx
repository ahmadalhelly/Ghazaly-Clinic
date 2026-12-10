'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

import type { Branch, BranchId } from '@/domain/branch'
import { sendVisit } from '@/lib/visit-beacon'

import { BookingSheet } from './BookingSheet'

type OpenOptions = { branch?: BranchId; procedure?: string }

type BookingState = {
  branches: Branch[]
  branch: Branch | undefined
  selectBranch: (id: BranchId) => void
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

  const open = useCallback((options: OpenOptions = {}) => {
    if (options.branch) setBranchId(options.branch)
    if (options.procedure !== undefined) setProcedure(options.procedure)
    setSession((value) => value + 1)
    setOpen(true)
    sendVisit({ kind: 'bookingOpen' })
  }, [])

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
    () => ({ branches, branch: branches.find((entry) => entry.id === branchId), selectBranch: setBranchId, open }),
    [branches, branchId, open],
  )

  return (
    <BookingContext.Provider value={value}>
      {children}
      <BookingSheet
        open={isOpen}
        session={session}
        onClose={() => setOpen(false)}
        procedures={procedures}
        procedure={procedure}
        onProcedureChange={setProcedure}
        whatsapp={whatsapp}
      />
    </BookingContext.Provider>
  )
}
