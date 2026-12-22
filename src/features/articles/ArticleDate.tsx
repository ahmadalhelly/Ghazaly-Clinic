const format = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

export function ArticleDate({ date }: { date: string }) {
  return <time dateTime={date}>{format.format(new Date(`${date}T12:00:00Z`))}</time>
}
