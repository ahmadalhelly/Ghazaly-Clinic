import { RichText, type JSXConvertersFunction } from '@payloadcms/richtext-lexical/react'
import type { ReactNode } from 'react'

import { SectionHead } from '@/components/layout/Section/Section'
import { Icon } from '@/components/ui/Icon'
import type { Media } from '@/payload-types'

import { pictureOf, type ProcedureDetails } from './procedure-details'
import styles from './ProcedureStory.module.css'
import { StoryPhoto } from './StoryPhoto'

type Props = Pick<ProcedureDetails, 'title' | 'body' | 'questions'> & { videos?: ReactNode }

const converters: JSXConvertersFunction = ({ defaultConverters }) => ({
  ...defaultConverters,
  upload: ({ node }) => {
    const picture = typeof node.value === 'object' ? pictureOf(node.value as Media) : null
    return picture && <StoryPhoto picture={picture} />
  },
})

export function ProcedureStory({ title, body, questions, videos }: Props) {
  const hasSide = questions.length > 0 || Boolean(videos)
  if (!body && !hasSide) return null
  return (
    <section className={`wrap ${styles.story}`} data-split={body && hasSide ? '' : undefined} aria-label={`تفاصيل ${title}`}>
      {body && <RichText data={body} converters={converters} className={styles.body} />}
      {hasSide && (
        <div className={styles.side}>
          {questions.length > 0 && (
            <div className={styles.questions}>
              <SectionHead title="أسئلة بتتسأل كتير" />
              <div className={styles.list}>
                {questions.map((entry) => (
                  <details key={entry.id} name="procedure-questions">
                    <summary>
                      <span>{entry.question}</span>
                      <Icon name="arrowDown" size={18} />
                    </summary>
                    <p>{entry.answer}</p>
                  </details>
                ))}
              </div>
            </div>
          )}
          {videos}
        </div>
      )}
    </section>
  )
}
