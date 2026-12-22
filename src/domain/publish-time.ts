const clock = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' })

const pad = (value: number) => String(value).padStart(2, '0')

// Every half hour of the day, for picking when something appears on the site.
export const DAY_TIMES = Array.from({ length: 48 }, (_, slot) => {
  const value = `${pad(Math.floor(slot / 2))}:${slot % 2 ? '30' : '00'}`
  return { value, label: clock.format(new Date(`2026-01-01T${value}:00Z`)) }
})

export function isWaiting(publishAt: string | null | undefined, now = Date.now()): boolean {
  return Boolean(publishAt) && Date.parse(publishAt ?? '') > now
}
