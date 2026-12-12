'use client'

import { useRef, useState } from 'react'

import type { GlobalChange } from '../actions/globals'
import { Icon } from '../shell/Icon'
import { useStage } from './EditScope'

type Cell = string | number | boolean | null
export type ListRow = { id?: string | null } & Record<string, Cell | undefined>

export type ListColumn =
  | { name: string; kind: 'text'; label: string; width?: number; dir?: 'ltr' }
  | { name: string; kind: 'number'; label: string; width?: number }
  | { name: string; kind: 'switch'; label: string }
  | { name: string; kind: 'label'; label: string; options: Record<string, string> }
  | { name: string; kind: 'choice'; label: string; options: { value: number | string; label: string }[] }

type Props = {
  slug: GlobalChange['slug']
  path: string
  rows: ListRow[]
  columns: ListColumn[]
  blank?: ListRow
  addLabel?: string
  removable?: boolean
  /** Many columns: cells wrap onto more lines on narrow screens instead of squeezing. */
  wrap?: boolean
}

type Keyed = { key: string; row: ListRow }

function serialize(rows: Keyed[]) {
  return rows.map(({ row }) => {
    const clean: Record<string, Cell> = {}
    for (const [name, value] of Object.entries(row)) if (value !== undefined && !(name === 'id' && !value)) clean[name] = value
    return clean
  })
}

// Edits a Payload array field in place: drag or arrow buttons to reorder, inline cells, add and remove.
export function EditList({ slug, path, rows, columns, blank, addLabel, removable = Boolean(blank), wrap = false }: Props) {
  const stage = useStage()
  const sequence = useRef(0)
  const nextKey = () => `row-${(sequence.current += 1)}`
  const [items, setItems] = useState<Keyed[]>(() => rows.map((row) => ({ key: row.id ?? nextKey(), row })))
  const initial = useRef(JSON.stringify(serialize(items)))
  const dragging = useRef<number | null>(null)
  const [dragged, setDragged] = useState<number | null>(null)

  const commit = (next: Keyed[]) => {
    setItems(next)
    const value = serialize(next)
    stage({ slug, path, value }, JSON.stringify(value) === initial.current)
  }

  const update = (index: number, name: string, value: Cell) =>
    commit(items.map((item, at) => (at === index ? { ...item, row: { ...item.row, [name]: value } } : item)))

  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length || from === to) return
    const next = [...items]
    next.splice(to, 0, ...next.splice(from, 1))
    commit(next)
  }

  return (
    <>
      <div className="gz-item-list">
        {items.map((item, index) => (
          <div
            key={item.key}
            className={wrap ? 'gz-item gz-item--wrap' : 'gz-item'}
            draggable
            data-dragging={dragged === index || undefined}
            onDragStart={() => {
              dragging.current = index
              setDragged(index)
            }}
            onDragEnd={() => setDragged(null)}
            onDragOver={(event) => event.preventDefault()}
            onDrop={() => {
              if (dragging.current !== null) move(dragging.current, index)
              dragging.current = null
              setDragged(null)
            }}
          >
            <span className="gz-grip" aria-hidden="true">
              <Icon name="grip" />
            </span>
            {columns.map((column) => {
              const value = item.row[column.name] ?? null
              if (column.kind === 'switch')
                return (
                  <button
                    key={column.name}
                    type="button"
                    role="switch"
                    className="gz-switch"
                    aria-checked={Boolean(value)}
                    aria-label={column.label}
                    onClick={() => update(index, column.name, !value)}
                  />
                )
              if (column.kind === 'label')
                return (
                  <div key={column.name} className="gz-grow">
                    <b>{column.options[String(value)] ?? String(value ?? '')}</b>
                  </div>
                )
              if (column.kind === 'choice')
                return (
                  <select
                    key={column.name}
                    className="gz-input"
                    style={wrap ? undefined : { flex: 1, minInlineSize: 0 }}
                    aria-label={column.label}
                    value={value === null ? '' : String(value)}
                    onChange={(event) =>
                      update(index, column.name, column.options.find((option) => String(option.value) === event.target.value)?.value ?? null)
                    }
                  >
                    <option value="" disabled>
                      {column.label}
                    </option>
                    {column.options.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                )
              const numeric = column.kind === 'number'
              return (
                <input
                  key={column.name}
                  className={`gz-input${numeric ? ' gz-num' : ''}`}
                  data-narrow={(wrap && column.width) || undefined}
                  style={
                    wrap ? undefined : column.width ? { inlineSize: column.width, flex: 'none', textAlign: 'center' } : { flex: 1, minInlineSize: 0 }
                  }
                  type={numeric ? 'number' : 'text'}
                  dir={column.kind === 'text' ? column.dir : undefined}
                  aria-label={column.label}
                  placeholder={column.label}
                  value={value === null ? '' : String(value)}
                  maxLength={numeric ? undefined : 300}
                  onChange={(event) =>
                    update(index, column.name, numeric ? (event.target.value === '' ? null : Number(event.target.value)) : event.target.value)
                  }
                />
              )
            })}
            <span className="gz-order">
              <button type="button" aria-label="لفوق" onClick={() => move(index, index - 1)} disabled={index === 0}>
                <Icon name="up" />
              </button>
              <button type="button" aria-label="لتحت" onClick={() => move(index, index + 1)} disabled={index === items.length - 1}>
                <Icon name="down" />
              </button>
            </span>
            {removable && (
              <button
                type="button"
                className="gz-icon-btn gz-icon-btn--sm"
                aria-label="احذف"
                onClick={() => commit(items.filter((_, at) => at !== index))}
              >
                <Icon name="x" />
              </button>
            )}
          </div>
        ))}
      </div>
      {blank && (
        <button
          type="button"
          className="gz-btn gz-btn--ghost gz-btn--sm gz-add"
          onClick={() => commit([...items, { key: nextKey(), row: { ...blank } }])}
        >
          <Icon name="plus" />
          {addLabel ?? 'ضيف'}
        </button>
      )}
    </>
  )
}
