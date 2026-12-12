'use client'

import { useId, useState, useTransition, type ReactNode } from 'react'

import type { GlobalChange } from '../actions/globals'
import { Titled } from '../ui/Help'
import { useCommit, useStage, useStagedValue } from './EditScope'

type Target = { slug: GlobalChange['slug']; path: string }
type Scalar = string | number | boolean | null

function useStaged<T extends Scalar>({ slug, path }: Target, initial: T): [T, (next: T) => void] {
  const stage = useStage()
  const [value, setValue] = useState(initial)
  const update = (next: T) => {
    setValue(next)
    stage({ slug, path, value: next }, next === initial)
  }
  return [value, update]
}

type FieldProps = Target & {
  label: ReactNode
  value: string | number | null | undefined
  hint?: ReactNode
  kind?: 'text' | 'area' | 'number' | 'secret'
  dir?: 'ltr'
  placeholder?: string
  min?: number
  max?: number
  maxLength?: number
}

// A saved key comes back masked, so it shows as saved and is replaced only when the user asks to change it.
function EditSecret({ label, value, hint, dir, placeholder, maxLength = 2000, ...target }: FieldProps) {
  const id = useId()
  const commit = useCommit()
  const saved = typeof value === 'string' && value !== ''
  const [replacing, setReplacing] = useState(!saved)
  const [typed, setTyped] = useState('')
  const [, stageValue] = useStaged<string>(target, saved ? String(value) : '')
  const [status, setStatus] = useState<{ tone: 'ok' | 'danger'; text: string } | null>(null)
  const [pending, startTransition] = useTransition()
  const stagedNow = useStagedValue(target.slug, target.path, null)

  if (typed && stagedNow === null) {
    setTyped('')
    setReplacing(false)
    setStatus({ tone: 'ok', text: 'تم حفظ المفتاح الجديد' })
  }

  const type = (next: string) => {
    setTyped(next)
    setStatus(null)
    stageValue(next || (saved ? String(value) : ''))
  }
  const cancel = () => {
    type('')
    setReplacing(false)
  }
  const save = () =>
    startTransition(async () => {
      const result = commit ? await commit(target.slug, target.path) : { ok: false as const, error: 'تعذر الحفظ' }
      if (!result.ok) {
        setStatus({ tone: 'danger', text: result.error })
        return
      }
      setTyped('')
      setReplacing(false)
      setStatus({ tone: 'ok', text: 'تم حفظ المفتاح الجديد' })
    })

  return (
    <div className="gz-field">
      {label && (
        <span>
          <Titled help={hint}>
            <label htmlFor={id}>{label}</label>
          </Titled>
        </span>
      )}
      {replacing ? (
        <div className="gz-secret">
          <input
            id={id}
            type="password"
            value={typed}
            dir={dir}
            maxLength={maxLength}
            placeholder={placeholder}
            autoComplete="new-password"
            spellCheck={false}
            onChange={(event) => type(event.target.value)}
          />
          <button type="button" className="gz-btn gz-btn--book gz-btn--sm" disabled={!typed.trim() || pending} onClick={save}>
            {pending ? 'جارٍ الحفظ…' : 'احفظ'}
          </button>
          {saved && (
            <button type="button" className="gz-btn gz-btn--ghost gz-btn--sm" disabled={pending} onClick={cancel}>
              إلغاء
            </button>
          )}
        </div>
      ) : (
        <div className="gz-secret">
          <span className="gz-secret__saved" id={id}>
            محفوظ ومشفر
          </span>
          <button type="button" className="gz-btn gz-btn--ghost gz-btn--sm" onClick={() => setReplacing(true)}>
            تغيير المفتاح
          </button>
        </div>
      )}
      {status && (
        <small className="gz-test" data-tone={status.tone} role="status">
          {status.text}
        </small>
      )}
    </div>
  )
}

export function EditField(props: FieldProps) {
  return props.kind === 'secret' ? <EditSecret {...props} /> : <PlainField {...props} />
}

function PlainField({ label, value, hint, kind = 'text', dir, placeholder, min, max, maxLength = 2000, ...target }: FieldProps) {
  const id = useId()
  const numeric = kind === 'number'
  const [current, setCurrent] = useStaged<string | number | null>(target, value ?? (numeric ? null : ''))
  const shown = current ?? ''
  const onChange = (raw: string) => setCurrent(numeric ? (raw === '' ? null : Number(raw)) : raw)

  return (
    <label className="gz-field" htmlFor={id}>
      {label && (
        <span>
          <Titled help={hint}>{label}</Titled>
        </span>
      )}
      {kind === 'area' ? (
        <textarea
          id={id}
          value={shown}
          dir={dir}
          placeholder={placeholder}
          maxLength={maxLength}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <input
          id={id}
          type={numeric ? 'number' : 'text'}
          inputMode={numeric ? 'numeric' : undefined}
          value={shown}
          dir={dir}
          min={min}
          max={max}
          maxLength={numeric ? undefined : maxLength}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={dir === 'ltr' ? false : undefined}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </label>
  )
}

type SwitchProps = Target & { checked: boolean | null | undefined; label: string; disabled?: boolean }

export function EditSwitch({ checked, label, disabled, ...target }: SwitchProps) {
  const [on, setOn] = useStaged(target, Boolean(checked))
  return (
    <button type="button" role="switch" className="gz-switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => setOn(!on)} />
  )
}

type ToggleProps = SwitchProps & { help?: ReactNode }

export function EditToggle({ help, ...props }: ToggleProps) {
  return (
    <div className="gz-toggle-row">
      <div>
        <b>
          <Titled help={help}>{props.label}</Titled>
        </b>
      </div>
      <EditSwitch {...props} />
    </div>
  )
}

type SegmentProps = Target & { value: string | null | undefined; options: { value: string; label: string }[]; label: string; grid?: boolean }

export function EditSegment({ value, options, label, grid, ...target }: SegmentProps) {
  const [current, setCurrent] = useStaged<string>(target, value ?? options[0]?.value ?? '')
  return (
    <div className={grid ? 'gz-seg gz-seg--grid' : 'gz-seg'} role="group" aria-label={label}>
      {options.map((option) => (
        <button key={option.value} type="button" aria-pressed={current === option.value} onClick={() => setCurrent(option.value)}>
          {option.label}
        </button>
      ))}
    </div>
  )
}

type RangeProps = Target & { value: number | null | undefined; label: string; min: number; max: number; unit?: string }

export function EditRange({ value, label, min, max, unit = '', ...target }: RangeProps) {
  const [current, setCurrent] = useStaged<number>(target, value ?? min)
  return (
    <label className="gz-field">
      <span>
        {label} <b className="gz-num">{`${current}${unit}`}</b>
      </span>
      <input type="range" className="gz-range" min={min} max={max} value={current} onChange={(event) => setCurrent(Number(event.target.value))} />
    </label>
  )
}

type MultiProps = Target & { value: string[] | null | undefined; options: { value: string; label: string; hint?: string }[] }

export function EditMultiToggle({ value, options, slug, path }: MultiProps) {
  const stage = useStage()
  const initial = value ?? []
  const [selected, setSelected] = useState(initial)
  const toggle = (option: string) => {
    const next = selected.includes(option) ? selected.filter((item) => item !== option) : [...selected, option]
    setSelected(next)
    const same = next.length === initial.length && next.every((item) => initial.includes(item))
    stage({ slug, path, value: next }, same)
  }
  return (
    <>
      {options.map((option) => (
        <div key={option.value} className="gz-toggle-row">
          <div>
            <b>{option.label}</b>
            {option.hint && <small className="gz-ltr">{option.hint}</small>}
          </div>
          <button
            type="button"
            role="switch"
            className="gz-switch"
            aria-checked={selected.includes(option.value)}
            aria-label={option.label}
            onClick={() => toggle(option.value)}
          />
        </div>
      ))}
    </>
  )
}
