'use client'

import type { ChangeEvent } from 'react'

type Props = { name: string; label: string }

export function SelectAll({ name, label }: Props) {
  const toggle = (event: ChangeEvent<HTMLInputElement>) => {
    const boxes = event.currentTarget.form?.querySelectorAll<HTMLInputElement>(`input[type="checkbox"][name="${name}"]:not(:disabled)`) ?? []
    for (const box of boxes) if (!box.closest('[hidden]')) box.checked = event.currentTarget.checked
  }
  return (
    <label className="gz-select-all">
      <input type="checkbox" className="gz-check" onChange={toggle} />
      <span>{label}</span>
    </label>
  )
}
