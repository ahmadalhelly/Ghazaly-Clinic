'use client'

import { useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/Button/Button'
import { IconButton } from '@/components/ui/IconButton/IconButton'
import { Sheet } from '@/components/ui/Sheet/Sheet'

import styles from './Noor.module.css'
import { noorReply, type NoorAction, type NoorKnowledge } from './noor-replies'

type Message = { id: number; from: 'noor' | 'me'; text: string; action?: NoorAction }

type Props = {
  greeting: string
  consent: string[]
  questions: string[]
  knowledge: NoorKnowledge
  whatsapp: string
}

const TYPING_MS = 750

// Any element with data-noor opens the assistant.
export function NoorSheet({ greeting, consent, questions, knowledge, whatsapp }: Props) {
  const [open, setOpen] = useState(false)
  const [agreed, setAgreed] = useState(false)
  const [started, setStarted] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [choices, setChoices] = useState<string[]>([])
  const [typing, setTyping] = useState(false)
  const [draft, setDraft] = useState('')
  const nextId = useRef(0)
  const list = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const timer = useRef(0)

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (!(event.target as Element | null)?.closest('[data-noor]')) return
      event.preventDefault()
      setOpen(true)
    }
    document.addEventListener('click', onClick)
    return () => {
      document.removeEventListener('click', onClick)
      window.clearTimeout(timer.current)
    }
  }, [])

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight })
  }, [messages, typing])

  function say(text: string, nextChoices: string[], action?: NoorAction) {
    setChoices([])
    setTyping(true)
    const quiet = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    timer.current = window.setTimeout(
      () => {
        setTyping(false)
        setMessages((current) => [...current, { id: nextId.current++, from: 'noor', text, action }])
        setChoices(nextChoices)
      },
      quiet ? 50 : TYPING_MS,
    )
  }

  function start() {
    if (!started) {
      setStarted(true)
      say(greeting, questions)
    }
    requestAnimationFrame(() => input.current?.focus())
  }

  function ask(question: string) {
    setMessages((current) => [...current, { id: nextId.current++, from: 'me', text: question }])
    const reply = noorReply(question, knowledge)
    say(reply.text, reply.choices ?? questions, reply.action)
  }

  const whatsappLink = `https://wa.me/${whatsapp.replace(/\D/g, '')}`

  return (
    <Sheet
      open={open}
      onClose={() => setOpen(false)}
      labelledBy="nrTitle"
      heading={
        <div className={styles.identity}>
          <span className={`serif ${styles.avatar}`} aria-hidden="true">
            N
          </span>
          <div>
            <h2 id="nrTitle">نور</h2>
            <small>مساعدة عيادات د. الغزالي</small>
          </div>
        </div>
      }
    >
      {!started ? (
        <div className={styles.consent}>
          <p className={styles.welcome}>أهلاً بيك. نور بتساعدك تعرف العملية المناسبة والمواعيد والفروع، وتحجزلك كشف.</p>
          {consent.length > 0 && (
            <ul>
              {consent.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          )}
          <label className={styles.check}>
            <input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} />
            قريت الكلام ده وموافق أبدأ المحادثة
          </label>
          <Button variant="ink" label="ابدأ المحادثة" className={styles.full} disabled={!agreed} onClick={start} />
        </div>
      ) : (
        <div className={styles.chat}>
          <div className={styles.messages} ref={list} aria-live="polite">
            {messages.map((message) => (
              <div key={message.id} className={`${styles.message} ${message.from === 'me' ? styles.mine : styles.hers}`}>
                {message.text}
                {message.action?.kind === 'book' && (
                  <Button
                    variant="book"
                    small
                    label={message.action.label}
                    className={styles.action}
                    data-ad-lead=""
                    data-book=""
                    data-book-procedure={message.action.procedure}
                  />
                )}
                {message.action?.kind === 'whatsapp' && (
                  <Button variant="glass" small label={message.action.label} className={styles.action} href={whatsappLink} data-ad-lead="" />
                )}
              </div>
            ))}
            {typing && (
              <div className={styles.typing} aria-label="نور بتكتب">
                <i />
                <i />
                <i />
              </div>
            )}
          </div>
          {choices.length > 0 && (
            <div className={styles.chips}>
              {choices.map((choice) => (
                <button key={choice} type="button" className={styles.chip} onClick={() => ask(choice)}>
                  {choice}
                </button>
              ))}
            </div>
          )}
          <form
            className={styles.compose}
            onSubmit={(event) => {
              event.preventDefault()
              const question = draft.trim().slice(0, 300)
              if (!question || typing) return
              setDraft('')
              ask(question)
            }}
          >
            <input
              ref={input}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              autoComplete="off"
              maxLength={300}
              placeholder="اكتب سؤالك…"
              aria-label="رسالتك"
            />
            <IconButton icon="arrow" label="إرسال" type="submit" className={styles.send} />
          </form>
        </div>
      )}
    </Sheet>
  )
}
