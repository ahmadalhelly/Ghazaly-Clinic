type RichText = { plain_text: string }

type Property =
  | { type: 'title'; title: RichText[] }
  | { type: 'rich_text'; rich_text: RichText[] }
  | { type: 'select'; select: { name: string } | null }
  | { type: 'status'; status: { name: string } | null }
  | { type: 'multi_select'; multi_select: { name: string }[] }
  | { type: 'date'; date: { start: string; end: string | null } | null }
  | { type: 'checkbox'; checkbox: boolean }
  | { type: 'number'; number: number | null }
  | { type: 'phone_number'; phone_number: string | null }
  | { type: string }

export type NotionPage = {
  id: string
  created_time: string
  properties: Record<string, Property>
}

function get(page: NotionPage, name: string): Property | undefined {
  return page.properties[name]
}

export function readText(page: NotionPage, name: string): string {
  const property = get(page, name)
  if (!property) return ''
  if (property.type === 'title' && 'title' in property) return property.title.map((part) => part.plain_text).join('').trim()
  if (property.type === 'rich_text' && 'rich_text' in property) return property.rich_text.map((part) => part.plain_text).join('').trim()
  if (property.type === 'phone_number' && 'phone_number' in property) return property.phone_number ?? ''
  return ''
}

export function readOption(page: NotionPage, name: string): string | null {
  const property = get(page, name)
  if (property?.type === 'select' && 'select' in property) return property.select?.name ?? null
  if (property?.type === 'status' && 'status' in property) return property.status?.name ?? null
  return null
}

export function readOptions(page: NotionPage, name: string): string[] {
  const property = get(page, name)
  if (property?.type === 'multi_select' && 'multi_select' in property) return property.multi_select.map((option) => option.name)
  return []
}

export function readDate(page: NotionPage, name: string): { start: string; end: string | null } | null {
  const property = get(page, name)
  if (property?.type === 'date' && 'date' in property) return property.date
  return null
}

export function readCheckbox(page: NotionPage, name: string): boolean {
  const property = get(page, name)
  return property?.type === 'checkbox' && 'checkbox' in property ? property.checkbox : false
}

export function readNumber(page: NotionPage, name: string): number | null {
  const property = get(page, name)
  return property?.type === 'number' && 'number' in property ? property.number : null
}
