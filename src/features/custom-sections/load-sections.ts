import config from '@payload-config'
import { getPayload } from 'payload'
import { cache } from 'react'

import { isSafeHref, type CustomSection, type SectionAction, type SectionBlock } from '@/domain/custom-section'
import type { Picture } from '@/domain/media'
import { toPicture } from '@/lib/media'
import type { Media, Page, SiteSection } from '@/payload-types'

type ActionFields = { kind?: string | null; label?: string | null; href?: string | null } | null | undefined

const NO_PICTURE: Picture = { src: '', alt: '', width: 1, height: 1 }

function pictureOf(media: number | Media | null | undefined): Picture | null {
  const picture = toPicture(media, NO_PICTURE)
  return picture.src ? picture : null
}

function actionOf(fields: ActionFields, whatsapp: string, procedure: string): SectionAction | null {
  const label = fields?.label?.trim()
  if (!fields || !label) return null
  if (fields.kind === 'book') return { kind: 'book', label, procedure }
  if (fields.kind === 'whatsapp') return { kind: 'link', label, href: `https://wa.me/${whatsapp.replace(/\D/g, '')}` }
  if (fields.kind === 'link' && fields.href && isSafeHref(fields.href)) return { kind: 'link', label, href: fields.href }
  return null
}

function blocksOf(doc: SiteSection, whatsapp: string): SectionBlock[] {
  return doc.blocks.flatMap((block): SectionBlock[] => {
    const id = block.id ?? `${doc.id}-${block.blockType}`
    if (block.blockType === 'text') return [{ id, kind: 'text', text: block.text, action: actionOf(block.action, whatsapp, doc.title ?? '') }]
    if (block.blockType === 'imageText') {
      const photo = pictureOf(block.photo)
      if (!photo) return []
      return [
        {
          id,
          kind: 'imageText',
          text: block.text,
          photo,
          photoSide: block.photoSide === 'end' ? 'end' : 'start',
          action: actionOf(block.action, whatsapp, doc.title ?? ''),
        },
      ]
    }
    const cards = (block.cards ?? []).map((card, k) => ({
      id: card.id ?? `${id}-${k}`,
      title: card.title,
      text: card.text ?? '',
      photo: pictureOf(card.photo),
      action: actionOf(card.action, whatsapp, card.title),
    }))
    return cards.length > 0 ? [{ id, kind: 'wheel', cards, dial: block.dial !== false }] : []
  })
}

export function toCustomSection(doc: SiteSection, whatsapp: string): CustomSection {
  return { id: doc.id, anchor: doc.anchor ?? null, eyebrow: doc.eyebrow ?? '', title: doc.title ?? '', blocks: blocksOf(doc, whatsapp) }
}

export const loadHomeSections = cache(async (whatsapp: string): Promise<CustomSection[]> => {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'site-sections',
    where: { and: [{ anchor: { exists: true } }, { _status: { equals: 'published' } }] },
    sort: '_order',
    depth: 1,
    limit: 50,
    overrideAccess: false,
  })
  return docs.map((doc) => toCustomSection(doc, whatsapp))
})

export type CustomPage = { title: string; description: string; sections: CustomSection[] }

export const loadPage = cache(async (slug: string, whatsapp: string): Promise<CustomPage | null> => {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'pages',
    where: { and: [{ slug: { equals: slug } }, { _status: { equals: 'published' } }] },
    depth: 2,
    limit: 1,
    overrideAccess: false,
  })
  const page = docs[0]
  if (!page) return null
  const sections = (page.sections ?? []).flatMap((section) =>
    typeof section === 'object' && section._status === 'published' ? [toCustomSection(section, whatsapp)] : [],
  )
  return { title: page.title, description: page.description ?? '', sections }
})

export const loadFooterPages = cache(async (): Promise<{ href: string; label: string }[]> => {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'pages',
    where: { and: [{ inFooter: { equals: true } }, { _status: { equals: 'published' } }] },
    sort: '_order',
    depth: 0,
    limit: 8,
    overrideAccess: false,
    select: { title: true, slug: true },
  })
  return docs.map((page: Pick<Page, 'title' | 'slug'>) => ({ href: `/${page.slug}`, label: page.title }))
})
