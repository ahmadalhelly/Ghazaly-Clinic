import { collectPaginatedAPI } from '@notionhq/client'

import { notion, queryAll } from './client'
import type { NotionPage } from './read-property'

type Person = { id: string; name: string; email: string }
type Directory = { at: number; people: Person[] }

const DIRECTORY_KEY = Symbol.for('ghazaly.notion.people')
const DIRECTORY_TTL_MS = 10 * 60_000

const tidy = (text: string) => text.trim().toLowerCase().replace(/\s+/g, ' ')

type RawUser = { id: string; type?: string; name?: string | null; person?: { email?: string } }

function toPerson(user: RawUser): Person | null {
  if (user.type && user.type !== 'person') return null
  return { id: user.id, name: tidy(user.name ?? ''), email: tidy(user.person?.email ?? '') }
}

function peopleOn(page: NotionPage): RawUser[] {
  return Object.values(page.properties).flatMap((property) => ('people' in property && Array.isArray(property.people) ? (property.people as RawUser[]) : []))
}

// Workspace members come from the users list; guests never appear there, so the people already tagged in the month sheet are added too.
async function directory(dataSourceId: string): Promise<Person[]> {
  const scope = globalThis as typeof globalThis & { [DIRECTORY_KEY]?: Directory }
  const cached = scope[DIRECTORY_KEY]
  if (cached && Date.now() - cached.at < DIRECTORY_TTL_MS) return cached.people

  const client = await notion()
  const [members, rows] = await Promise.all([
    collectPaginatedAPI(client.users.list, {}).catch(() => []),
    queryAll(dataSourceId).catch(() => []),
  ])
  const byId = new Map<string, Person>()
  for (const user of [...(members as RawUser[]), ...rows.flatMap(peopleOn)]) {
    const person = toPerson(user)
    if (!person) continue
    const known = byId.get(person.id)
    byId.set(person.id, { id: person.id, name: person.name || known?.name || '', email: person.email || known?.email || '' })
  }
  const people = [...byId.values()]
  if (people.length > 0) scope[DIRECTORY_KEY] = { at: Date.now(), people }
  return people
}

// Email is the reliable match; the name is used only when Notion hides emails from the integration.
export async function notionPersonFor(staff: { email: string; name: string }, dataSourceId: string): Promise<string | null> {
  const people = await directory(dataSourceId)
  const email = tidy(staff.email)
  const byEmail = email ? people.find((person) => person.email === email) : undefined
  if (byEmail) return byEmail.id
  const name = tidy(staff.name)
  const byName = name ? people.filter((person) => person.name === name) : []
  return byName.length === 1 && byName[0] ? byName[0].id : null
}
