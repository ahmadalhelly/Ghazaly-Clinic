'use client'

import { useCallback, useState } from 'react'

import { addClosure } from '../actions/schedule'
import { Icon } from '../shell/Icon'
import { SheetLayer } from '../ui/Sheet'

type Props = { branches: { value: string; label: string }[]; today: string; openOnLoad?: boolean }

export function ClosureSheet({ branches, today, openOnLoad = false }: Props) {
  const [open, setOpen] = useState(openOnLoad)

  const close = useCallback(() => setOpen(false), [])

  return (
    <>
      <button type="button" className="gz-btn gz-btn--book gz-btn--sm" onClick={() => setOpen(true)}>
        <Icon name="plus" />
        اقفل يوم
      </button>
      {open && (
        <SheetLayer onClose={close}>
          <form
            className="gz-sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="closure-title"
            action={async (data) => {
              await addClosure(data)
              setOpen(false)
            }}
          >
            <div className="gz-sheet-head">
              <h3 id="closure-title">اقفل يوم</h3>
              <button type="button" className="gz-icon-btn" aria-label="اقفل" onClick={() => setOpen(false)}>
                <Icon name="x" />
              </button>
            </div>
            <label className="gz-field">
              <span>السبب</span>
              <input name="reason" required minLength={2} maxLength={120} placeholder="إجازة رسمية، مؤتمر…" />
            </label>
            <div className="gz-fields">
              <label className="gz-field">
                <span>من</span>
                <input type="date" name="from" required min={today} />
              </label>
              <label className="gz-field">
                <span>لحد (اختياري)</span>
                <input type="date" name="to" min={today} />
              </label>
            </div>
            <label className="gz-field">
              <span>الفرع</span>
              <select name="branch" defaultValue="all">
                {branches.map((branch) => (
                  <option key={branch.value} value={branch.value}>
                    {branch.label}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit" className="gz-btn gz-btn--book">
              اقفل اليوم
            </button>
          </form>
        </SheetLayer>
      )}
    </>
  )
}
