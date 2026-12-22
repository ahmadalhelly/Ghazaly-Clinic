import type { ReactNode } from 'react'

import { SectionHead } from '@/components/layout/Section/Section'
import { Icon } from '@/components/ui/Icon'
import { Prose } from '@/components/ui/Prose/Prose'

import type { ProcedureDetails } from './procedure-details'
import styles from './ProcedureStory.module.css'

type Props = Pick<ProcedureDetails, 'title' | 'body' | 'questions'> & { videos?: ReactNode }

export function ProcedureStory({ title, body, questions, videos }: Props) {
  const hasSide = questions.length > 0 || Boolean(videos)
  if (!body && !hasSide) return null
  return (
    <section className={`wrap ${styles.story}`} data-split={body && hasSide ? '' : undefined} aria-label={`تفاصيل ${title}`}>
      {body && <Prose body={body} />}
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
