'use client'

import { useState, useTransition } from 'react'

import { WRITING_TASK_LABEL, WRITING_TASKS, WRITING_TEXT_LIMIT, type WritingResult, type WritingTask } from '@/domain/writing'

import { requestWriting } from '../actions/writing'
import { CopyLink } from './CopyLink'

const PROBLEM: Record<Extract<WritingResult, { ok: false }>['reason'], string> = {
  invalid: 'اكتب أو الصق النص الأول.',
  missingKey: 'مفتاح Claude لسه مش متحط. حطه من صفحة التكاملات.',
  rejectedKey: 'Claude رفض المفتاح. حط مفتاح جديد من صفحة التكاملات.',
  refused: 'Claude ما رضيش يكتب النص ده. غيّر الصياغة وجرّب تاني.',
  tooLong: 'الرد طلع أطول من المسموح. جرّب نص أقصر.',
  busy: 'طلبات كتير ورا بعض. استنى شوية وجرّب تاني.',
  failed: 'حصلت مشكلة في الاتصال بـ Claude. جرّب تاني بعد شوية.',
}

export function WritingAssistant() {
  const [task, setTask] = useState<WritingTask>('polish')
  const [text, setText] = useState('')
  const [result, setResult] = useState<WritingResult | null>(null)
  const [pending, startTransition] = useTransition()

  const submit = () => startTransition(async () => setResult(await requestWriting({ task, text })))

  return (
    <div className="gz-writer">
      <div className="gz-chips" role="group" aria-label="المطلوب">
        {WRITING_TASKS.map((option) => (
          <button key={option} type="button" className="gz-chip" aria-pressed={task === option} onClick={() => setTask(option)}>
            {WRITING_TASK_LABEL[option]}
          </button>
        ))}
      </div>
      <label className="gz-field">
        <span>النص</span>
        <textarea rows={8} maxLength={WRITING_TEXT_LIMIT} value={text} onChange={(event) => setText(event.target.value)} dir="auto" />
      </label>
      <button type="button" className="gz-btn gz-btn--book" disabled={pending || text.trim().length < 2} onClick={submit}>
        {pending ? 'بيكتب…' : WRITING_TASK_LABEL[task]}
      </button>
      {result && !pending && (
        <div className="gz-writer-result" aria-live="polite">
          {result.ok ? (
            result.parts.map((part) => (
              <div key={part.label || 'text'} className="gz-writer-part">
                {part.label && <small>{part.label}</small>}
                <p dir="auto">{part.value}</p>
                <CopyLink link={part.value} label="انسخ" />
              </div>
            ))
          ) : (
            <p className="gz-notice" role="alert">
              {PROBLEM[result.reason]}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
