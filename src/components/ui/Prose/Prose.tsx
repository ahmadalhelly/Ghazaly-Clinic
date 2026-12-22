import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import { LinkJSXConverter, RichText, type JSXConvertersFunction } from '@payloadcms/richtext-lexical/react'

import { sitePhoto } from '@/lib/media'
import type { Media } from '@/payload-types'

import styles from './Prose.module.css'
import { ProsePhoto } from './ProsePhoto'

const HOME_OF: Record<string, string> = { procedures: '/procedures/', articles: '/articles/', pages: '/' }

type LinkedDoc = { relationTo?: string; value?: unknown } | null | undefined

function internalHref(doc: LinkedDoc): string {
  const base = HOME_OF[doc?.relationTo ?? '']
  const target = doc?.value
  return base && typeof target === 'object' && target !== null && 'slug' in target ? `${base}${String(target.slug)}` : '/'
}

const converters: JSXConvertersFunction = ({ defaultConverters }) => ({
  ...defaultConverters,
  ...LinkJSXConverter({ internalDocToHref: ({ linkNode }) => internalHref(linkNode.fields.doc) }),
  upload: ({ node }) => {
    const picture = typeof node.value === 'object' ? sitePhoto(node.value as Media) : null
    return picture && <ProsePhoto picture={picture} />
  },
})

export function Prose({ body }: { body: SerializedEditorState }) {
  return <RichText data={body} converters={converters} className={styles.prose} />
}
