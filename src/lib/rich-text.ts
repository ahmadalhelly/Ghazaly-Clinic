import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'

const WORDS_PER_MINUTE = 180

type StoredText = { root: unknown }

function textOf(node: unknown): string {
  if (typeof node !== 'object' || node === null) return ''
  if ('text' in node && typeof node.text === 'string') return node.text
  return 'children' in node && Array.isArray(node.children) ? node.children.map(textOf).join(' ') : ''
}

// The editor saves a lone empty paragraph once someone clicks into the field, which is still "no text".
export function hasText(node: unknown): boolean {
  if (typeof node !== 'object' || node === null) return false
  if ('text' in node && typeof node.text === 'string' && node.text.trim()) return true
  if ('type' in node && node.type === 'upload') return true
  return 'children' in node && Array.isArray(node.children) && node.children.some(hasText)
}

// Payload's generated type and the renderer's type describe the same stored JSON.
export function writtenBody(body: StoredText | null | undefined): SerializedEditorState | null {
  return hasText(body?.root) ? (body as SerializedEditorState) : null
}

export function readingMinutes(body: StoredText | null | undefined): number {
  const words = textOf(body?.root).split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE))
}
