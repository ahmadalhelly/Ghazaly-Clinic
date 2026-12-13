'use client'

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from 'react'
import { createPortal, flushSync } from 'react-dom'

export type SelectOption = { value: string; label: string; disabled?: boolean }

type Props = {
  options: readonly SelectOption[]
  value?: string
  defaultValue?: string
  onChange?: (value: string) => void
  name?: string
  required?: boolean
  disabled?: boolean
  // Shown on the closed box while nothing is picked, and as the list's title on a phone.
  placeholder?: string
  title?: string
  className?: string
  // For the wrapper, when a parent's layout targets its direct child (a growing item in a row).
  wrapClassName?: string
  id?: string
  'aria-label'?: string
  'data-tone'?: string
}

const PHONE = '(max-width: 640px)'
const GAP = 6
const MOST = 320
const LEAST = 160

const subscribe = () => () => {}
const onClient = () => true
const onServer = () => false

type Place = { top?: number; bottom?: number; left: number; width: number; height: number }

// Where the open list sits on a computer: under the box, or above it when the page has more room there, never taller than the room.
function placeUnder(box: DOMRect): Place {
  const below = window.innerHeight - box.bottom - GAP * 2
  const above = box.top - GAP * 2
  const up = below < LEAST && above > below
  const height = Math.max(LEAST, Math.min(MOST, up ? above : below))
  const width = Math.max(box.width, 200)
  const left = Math.min(Math.max(8, box.right - width), window.innerWidth - width - 8)
  return up ? { bottom: window.innerHeight - box.top + GAP, left, width, height } : { top: box.bottom + GAP, left, width, height }
}

// The dashboard's own drop-down: a glass list instead of the phone's full-screen picker. On a computer it opens under the box
// with a capped height; on a phone it rises from the bottom over a dimmed page, and a tap outside, Escape or the back button
// closes it. A hidden native select carries the value, so forms, `name`, `required` and the browser's checks work as before.
export function Select({
  options,
  value,
  defaultValue,
  onChange,
  name,
  required,
  disabled,
  placeholder,
  title,
  className,
  wrapClassName,
  id,
  ...aria
}: Props) {
  const mounted = useSyncExternalStore(subscribe, onClient, onServer)
  const [own, setOwn] = useState(defaultValue ?? (placeholder ? '' : (options[0]?.value ?? '')))
  const current = value ?? own
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [place, setPlace] = useState<Place | null>(null)
  const [phone, setPhone] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const native = useRef<HTMLSelectElement>(null)
  const pushed = useRef(false)
  const listId = useId()
  const picked = options.find((option) => option.value === current)

  const close = useCallback((refocus = true) => {
    setOpen(false)
    if (pushed.current) {
      pushed.current = false
      window.history.back()
    }
    if (refocus) trigger.current?.focus()
  }, [])

  const show = () => {
    if (disabled) return
    const small = window.matchMedia(PHONE).matches
    setPhone(small)
    if (!small && trigger.current) setPlace(placeUnder(trigger.current.getBoundingClientRect()))
    setActive(
      Math.max(
        0,
        options.findIndex((option) => option.value === current),
      ),
    )
    setOpen(true)
  }

  const choose = (index: number) => {
    const option = options[index]
    if (!option || option.disabled) return
    // The hidden select takes the value at once, so a form submitted from onChange sends the new choice.
    if (native.current) native.current.value = option.value
    flushSync(() => setOwn(option.value))
    close()
    if (option.value !== current) onChange?.(option.value)
  }

  // A phone's back button closes the list instead of leaving the page; the extra history entry is the page's own.
  useEffect(() => {
    if (!open || !phone) return
    window.history.pushState(window.history.state, '', window.location.href)
    pushed.current = true
    const back = () => {
      pushed.current = false
      setOpen(false)
    }
    window.addEventListener('popstate', back)
    return () => window.removeEventListener('popstate', back)
  }, [open, phone])

  useEffect(() => {
    if (!open) return
    const outside = (event: PointerEvent) => {
      const target = event.target as Node
      if (!list.current?.contains(target) && !trigger.current?.contains(target)) close(false)
    }
    const follow = (event: Event) => {
      if (phone || !trigger.current || list.current?.contains(event.target as Node)) return
      setPlace(placeUnder(trigger.current.getBoundingClientRect()))
    }
    document.addEventListener('pointerdown', outside)
    window.addEventListener('resize', follow)
    window.addEventListener('scroll', follow, true)
    return () => {
      document.removeEventListener('pointerdown', outside)
      window.removeEventListener('resize', follow)
      window.removeEventListener('scroll', follow, true)
    }
  }, [open, phone, close])

  useLayoutEffect(() => {
    if (!open) return
    list.current?.focus({ preventScroll: true })
    list.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  const step = (from: number, by: number) => {
    for (let index = from + by; index >= 0 && index < options.length; index += by) if (!options[index]?.disabled) return index
    return from
  }

  const onListKey = (event: KeyboardEvent) => {
    if (event.key === 'ArrowDown') setActive((index) => step(index, 1))
    else if (event.key === 'ArrowUp') setActive((index) => step(index, -1))
    else if (event.key === 'Home') setActive(step(-1, 1))
    else if (event.key === 'End') setActive(step(options.length, -1))
    else if (event.key === 'Enter' || event.key === ' ') choose(active)
    else if (event.key === 'Escape' || event.key === 'Tab') close(event.key === 'Escape')
    else {
      // A letter jumps to the next choice that starts with it.
      const letter = event.key.length === 1 ? event.key.toLowerCase() : ''
      const next = letter ? options.findIndex((option, index) => index > active && option.label.toLowerCase().startsWith(letter)) : -1
      if (next >= 0) setActive(next)
      else return
    }
    event.preventDefault()
  }

  const onTriggerKey = (event: KeyboardEvent) => {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
      event.preventDefault()
      show()
    }
  }

  const style =
    place && !phone ? { top: place.top, bottom: place.bottom, left: place.left, inlineSize: place.width, maxBlockSize: place.height } : undefined

  return (
    <span className={['gz-select', wrapClassName].filter(Boolean).join(' ')} data-open={open || undefined}>
      <button
        ref={trigger}
        type="button"
        id={id}
        className={['gz-select__trigger', className].filter(Boolean).join(' ')}
        data-tone={aria['data-tone']}
        disabled={disabled}
        aria-label={aria['aria-label']}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => (open ? close() : show())}
        onKeyDown={onTriggerKey}
      >
        <span className="gz-select__value" data-empty={!picked || picked.value === '' || undefined}>
          {picked?.label ?? placeholder ?? ''}
        </span>
        <svg className="gz-select__chevron" viewBox="0 0 24 24" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      <select
        ref={native}
        className="gz-select__native"
        name={name}
        required={required}
        disabled={disabled}
        value={current}
        onChange={() => {}}
        tabIndex={-1}
        aria-hidden="true"
      >
        {placeholder !== undefined && !options.some((option) => option.value === '') && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {mounted &&
        open &&
        createPortal(
          <div className="gz-select-layer" data-phone={phone || undefined}>
            {phone && <div className="gz-select-layer__scrim" aria-hidden="true" />}
            <div className="gz-select-pop" style={style} dir="rtl">
              {phone && (title ?? aria['aria-label'] ?? placeholder) && (
                <b className="gz-select-pop__title">{title ?? aria['aria-label'] ?? placeholder}</b>
              )}
              <ul
                ref={list}
                id={listId}
                role="listbox"
                tabIndex={-1}
                aria-label={title ?? aria['aria-label']}
                aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
                className="gz-select-pop__list"
                onKeyDown={onListKey}
              >
                {options.map((option, index) => (
                  <li
                    key={option.value}
                    id={`${listId}-${index}`}
                    data-index={index}
                    role="option"
                    aria-selected={option.value === current}
                    aria-disabled={option.disabled || undefined}
                    data-active={index === active || undefined}
                    className="gz-select-pop__option"
                    onPointerEnter={() => setActive(index)}
                    onClick={() => choose(index)}
                  >
                    <span>{option.label || '—'}</span>
                    {option.value === current && (
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="m5 12.5 4.5 4.5L19 7.5" />
                      </svg>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>,
          document.body,
        )}
    </span>
  )
}
