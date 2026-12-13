type RichText = { plain_text: string; type?: string; mention?: { type: string; date?: { start: string } } }

type User = { id: string; name?: string | null }

type NotionFile = { name: string; type: 'file' | 'external'; file?: { url: string }; external?: { url: string } }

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
  | { type: 'people'; people: User[] }
  | { type: 'last_edited_by'; last_edited_by: User }
  | { type: 'created_by'; created_by: User }
  | { type: 'files'; files: NotionFile[] }
  | { type: string }

export type NotionPage = {
  id: string
  created_time: string
  last_edited_time?: string
  url?: string
  properties: Record<string, Property>
}

function get(page: NotionPage, name: string): Property | undefined {
  return page.properties[name]
}

export function readText(page: NotionPage, name: string): string {
  const property = get(page, name)
  if (!property) return ''
  if (property.type === 'title' && 'title' in property)
    return property.title
      .map((part) => part.plain_text)
      .join('')
      .trim()
  if (property.type === 'rich_text' && 'rich_text' in property)
    return property.rich_text
      .map((part) => part.plain_text)
      .join('')
      .trim()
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

export function readMentionedDate(page: NotionPage, name: string): string | null {
  const property = get(page, name)
  if (property?.type !== 'title' || !('title' in property)) return null
  return property.title.find((part) => part.mention?.type === 'date')?.mention?.date?.start ?? null
}

export function readPeople(page: NotionPage, name: string, options: { skipBots?: boolean } = {}): string[] {
  const property = get(page, name)
  if (!property) return []
  const users =
    property.type === 'people' && 'people' in property
      ? property.people
      : property.type === 'last_edited_by' && 'last_edited_by' in property
        ? [property.last_edited_by]
        : property.type === 'created_by' && 'created_by' in property
          ? [property.created_by]
          : []
  return users
    .filter((user) => !options.skipBots || !('type' in user) || user.type !== 'bot')
    .flatMap((user) => ('name' in user ? (user.name ?? []) : []))
}

export function readFiles(page: NotionPage, name: string): { name: string; url: string }[] {
  const property = get(page, name)
  if (property?.type !== 'files' || !('files' in property)) return []
  return property.files.flatMap((file) => {
    const url = file.file?.url ?? file.external?.url
    return url ? [{ name: file.name, url }] : []
  })
}
