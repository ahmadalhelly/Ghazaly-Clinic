export type Option = { value: string; label: string }

export const asOptions = (names: string[]): Option[] => names.map((name) => ({ value: name, label: name }))

export function Choice({
  name,
  label,
  options,
  defaultValue,
  blank = '—',
}: {
  name: string
  label: string
  options: Option[]
  defaultValue?: string | null
  blank?: string | null
}) {
  const current = defaultValue ?? ''
  // A value the sheet no longer offers is kept, so saving the form never silently clears it.
  const all = current && !options.some((option) => option.value === current) ? [{ value: current, label: current }, ...options] : options
  return (
    <label className="gz-field">
      <span>{label}</span>
      <select name={name} defaultValue={current}>
        {blank !== null && <option value="">{blank}</option>}
        {all.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}

export function Amount({ defaultValue }: { defaultValue?: number | null }) {
  return (
    <label className="gz-field">
      <span>قيمة التحويل (جنيه)</span>
      <input name="transferAmount" type="number" min={0} max={10_000_000} step={1} inputMode="numeric" dir="ltr" defaultValue={defaultValue ?? ''} />
    </label>
  )
}

export function Notes({ defaultValue }: { defaultValue?: string }) {
  return (
    <label className="gz-field">
      <span>ملاحظات (NOTES)</span>
      <textarea name="notes" maxLength={2000} defaultValue={defaultValue ?? ''} />
    </label>
  )
}
