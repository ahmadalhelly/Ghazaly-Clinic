import type { SerializedEditorState } from '@payloadcms/richtext-lexical/lexical'
import { RichText } from '@payloadcms/richtext-lexical/react'

import styles from './LegalPage.module.css'

type Props = { title: string; content: SerializedEditorState | null | undefined; whatsapp: string }

export function LegalPage({ title, content, whatsapp }: Props) {
  return (
    <article className={`wrap ${styles.page}`}>
      <h1>{title}</h1>
      {content ? (
        <RichText data={content} className={styles.body} />
      ) : (
        <p className={styles.body}>
          الصفحة دي بتتجهز. لو عندك أي سؤال، كلمنا على{' '}
          <a href={`https://wa.me/${whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer">
            واتساب العيادة
          </a>
          .
        </p>
      )}
    </article>
  )
}
