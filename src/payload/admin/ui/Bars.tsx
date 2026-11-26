export type BarRow = { label: string; value: number | null; display?: string; note?: string }

export function Bars({ rows, suffix = '' }: { rows: BarRow[]; suffix?: string }) {
  const max = Math.max(...rows.map((row) => row.value ?? 0), 1)
  return (
    <div className="gz-bars">
      {rows.map((row) => (
        <div key={row.label} className="gz-bar">
          <span>{row.label}</span>
          <i>
            <i style={{ inlineSize: `${((row.value ?? 0) / max) * 100}%` }} />
          </i>
          <b className="gz-num" data-empty={row.value === null || undefined}>
            {row.display ?? (row.value === null ? '—' : `${row.value.toLocaleString('en-US')}${suffix}`)}
          </b>
          {row.note && <small>{row.note}</small>}
        </div>
      ))}
    </div>
  )
}
