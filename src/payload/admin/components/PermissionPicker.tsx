'use client'

import { FieldDescription, FieldError, FieldLabel, useConfig, useField, useFormFields } from '@payloadcms/ui'
import type { SelectFieldClientProps } from 'payload'
import { useEffect, useState, type DragEvent } from 'react'

// `fromRole`: the choices are only what the member's role gives (for permissions taken from one member).
// `beyondRole`: the choices are only what the role doesn't give (for permissions added to one member).
type Props = SelectFieldClientProps & { pickedTitle?: string; restTitle?: string; fromRole?: boolean; beyondRole?: boolean }
type Item = { value: string; label: string }
type Side = 'rest' | 'picked'

const DRAG_TYPE = 'application/x-gz-permission'

function labelOf(label: unknown, value: string): string {
  if (typeof label === 'string') return label
  if (label && typeof label === 'object') {
    const text = Object.values(label as Record<string, unknown>).find((entry) => typeof entry === 'string')
    if (typeof text === 'string') return text
  }
  return value
}

// The permissions of the role picked in the same form, read again whenever the role changes. Null while no role is picked.
function useRolePermissions(enabled: boolean): Set<string> | null {
  const { config } = useConfig()
  const role = useFormFields(([fields]) => fields.role?.value)
  const id = role && typeof role === 'object' && 'id' in role ? (role as { id: unknown }).id : role
  const key = enabled && (typeof id === 'string' || typeof id === 'number') ? String(id) : null
  const [found, setFound] = useState<{ key: string; permissions: Set<string> } | null>(null)

  useEffect(() => {
    if (!key) return
    const controller = new AbortController()
    fetch(`${config.serverURL}${config.routes.api}/roles/${encodeURIComponent(key)}?depth=0`, {
      credentials: 'include',
      signal: controller.signal,
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((doc: { permissions?: unknown } | null) => {
        const list = Array.isArray(doc?.permissions) ? doc.permissions.filter((item): item is string => typeof item === 'string') : []
        setFound({ key, permissions: new Set(list) })
      })
      .catch(() => {})
    return () => controller.abort()
  }, [key, config.serverURL, config.routes.api])

  if (!key) return null
  return found?.key === key ? found.permissions : new Set()
}

// A many-choice field shown as two boxes: what's left on one side, what's given on the other. On a computer a permission
// can be dragged from one box to the other; anywhere, a tap or Enter on it moves it across, which is how a phone uses it.
export function PermissionPicker({ field, path, pickedTitle = 'الممنوحة', restTitle = 'المتاحة', fromRole = false, beyondRole = false }: Props) {
  const { value, setValue, showError, disabled } = useField<string[]>({ potentiallyStalePath: path })
  const readOnly = disabled || Boolean(field.admin?.readOnly)
  const [over, setOver] = useState<Side | null>(null)
  const byRole = fromRole || beyondRole
  const roleGives = useRolePermissions(byRole)
  const picked = new Set(Array.isArray(value) ? value : [])
  const items: Item[] = (field.options ?? [])
    .map((option) =>
      typeof option === 'string'
        ? { value: option, label: option }
        : { value: String(option.value), label: labelOf(option.label, String(option.value)) },
    )
    // A choice already made stays visible even if the role changed under it, so it can be undone.
    .filter((item) => {
      if (picked.has(item.value) || !byRole) return true
      if (roleGives === null) return false
      return fromRole ? roleGives.has(item.value) : !roleGives.has(item.value)
    })
  const description = field.admin?.description

  // The saved list keeps the options' own order, so the same choices always read the same way.
  const save = (next: Set<string>) => setValue(items.filter((item) => next.has(item.value)).map((item) => item.value))

  const move = (item: string, to: Side) => {
    if (readOnly) return
    const next = new Set(picked)
    if (to === 'picked') next.add(item)
    else next.delete(item)
    save(next)
  }

  const moveAll = (to: Side) => {
    if (readOnly) return
    save(new Set(to === 'picked' ? items.map((item) => item.value) : []))
  }

  const onDrop = (side: Side) => (event: DragEvent) => {
    event.preventDefault()
    setOver(null)
    const item = event.dataTransfer.getData(DRAG_TYPE)
    if (item) move(item, side)
  }

  const box = (side: Side) => {
    const list = items.filter((item) => picked.has(item.value) === (side === 'picked'))
    const other: Side = side === 'picked' ? 'rest' : 'picked'
    return (
      <section
        className="gz-pick-box"
        data-side={side}
        data-over={over === side || undefined}
        aria-label={side === 'picked' ? pickedTitle : restTitle}
        onDragOver={(event) => {
          if (readOnly || !event.dataTransfer.types.includes(DRAG_TYPE)) return
          event.preventDefault()
          event.dataTransfer.dropEffect = 'move'
          if (over !== side) setOver(side)
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(null)
        }}
        onDrop={onDrop(side)}
      >
        <header className="gz-pick-box__head">
          <b>
            {side === 'picked' ? pickedTitle : restTitle} <span className="gz-num">({list.length})</span>
          </b>
          {!readOnly && list.length > 0 && (
            <button type="button" className="gz-pick-box__all" onClick={() => moveAll(other)}>
              {side === 'picked' ? 'شيل الكل' : 'نقل الكل'}
            </button>
          )}
        </header>
        {list.length === 0 ? (
          <p className="gz-pick-box__empty">{readOnly ? 'مفيش' : side === 'picked' ? 'اسحب صلاحية لهنا أو اضغط عليها' : 'كله اتنقل'}</p>
        ) : (
          <ul className="gz-pick-box__list">
            {list.map((item) => (
              <li key={item.value}>
                <button
                  type="button"
                  className="gz-pick-chip"
                  disabled={readOnly}
                  draggable={!readOnly}
                  title={side === 'picked' ? 'اضغط عشان تشيلها' : 'اضغط عشان تضيفها'}
                  onDragStart={(event) => {
                    event.dataTransfer.setData(DRAG_TYPE, item.value)
                    event.dataTransfer.effectAllowed = 'move'
                  }}
                  onDragEnd={() => setOver(null)}
                  onClick={() => move(item.value, other)}
                >
                  <span>{item.label}</span>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d={side === 'picked' ? 'M6 6l12 12M18 6 6 18' : 'M12 5v14M5 12h14'} />
                  </svg>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    )
  }

  return (
    <div className="field-type gz-pick">
      <FieldLabel label={field.label} path={path} required={field.required} />
      {byRole && roleGives === null && <p className="gz-muted">اختار دور للعضو الأول عشان تظهر صلاحياته هنا.</p>}
      <div className="gz-pick__boxes">
        {box('picked')}
        {box('rest')}
      </div>
      {typeof description === 'string' && <FieldDescription description={description} path={path} />}
      {showError && <FieldError path={path} />}
    </div>
  )
}
