'use client'

import { useEffect, useRef, type ReactNode } from 'react'

import { IconButton } from '../IconButton/IconButton'
import styles from './Sheet.module.css'

type Props = {
  open: boolean
  onClose: () => void
  labelledBy: string
  heading: ReactNode
  children: ReactNode
}

// A modal <dialog>: a bottom sheet on phones and a centred card on larger screens.
export function Sheet({ open, onClose, labelledBy, heading, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const el = dialog.current
    if (!el) return
    if (open && !el.open) {
      document.querySelectorAll<HTMLDialogElement>('dialog[open]').forEach((other) => other.close())
      el.showModal()
    } else if (!open && el.open) {
      el.close()
    }
  }, [open])

  return (
    <dialog
      ref={dialog}
      dir="rtl"
      className={styles.sheet}
      aria-labelledby={labelledBy}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current?.close()
      }}
    >
      <div className={styles.panel}>
        <span className={styles.grip} aria-hidden="true" />
        <div className={styles.head}>
          {heading}
          <IconButton icon="close" label="إغلاق" iconSize={16} stroke={1.6} onClick={() => dialog.current?.close()} />
        </div>
        {children}
      </div>
    </dialog>
  )
}
