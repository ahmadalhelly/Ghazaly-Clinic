'use client'

import { useState, useTransition } from 'react'

import { decideDuplicate, removeDuplicateCopy, type PayrollResult } from '../actions/payroll'
import type { CaseChoice, Duplicate } from '../data/payroll-cases'
import { SOURCE_LABEL } from '../labels'
import { Card } from '../ui/Card'
import { Pill } from '../ui/Status'
import { ConfirmButton } from './ConfirmButton'

type Props = { month: string; duplicates: Duplicate[]; members: { id: number; name: string }[] }

type Option = { value: string; label: string; choice: CaseChoice; member: number | null }

function DuplicateRow({ month, duplicate, members }: { month: string; duplicate: Duplicate; members: Props['members'] }) {
  const [status, setStatus] = useState<Extract<PayrollResult, { ok: false }> | null>(null)
  const [pending, startTransition] = useTransition()
  const owners = new Set(duplicate.copies.map((copy) => copy.owner))
  const shared = owners.size > 1
  const options: Option[] = [
    { value: 'share', label: 'شير بين الفريق', choice: 'share', member: null },
    ...members.map((member) => ({ value: `member-${member.id}`, label: `لـ ${member.name} بس`, choice: 'member' as const, member: member.id })),
    { value: 'exclude', label: 'متتحسبش في الكوميشن', choice: 'exclude', member: null },
  ]
  const current = duplicate.decision.choice === 'member' ? `member-${duplicate.decision.member}` : duplicate.decision.choice

  const run = (action: () => Promise<PayrollResult>) =>
    startTransition(async () => {
      const result = await action()
      setStatus(result.ok ? null : result)
    })

  return (
    <div className="gz-list-row gz-duplicate" aria-busy={pending || undefined}>
      <div className="gz-duplicate__head">
        <b className="gz-grow">{duplicate.patient}</b>
        {shared ? (
          <select
            className="gz-duplicate__choice"
            aria-label="طريقة حساب الحالة"
            value={current}
            disabled={pending}
            onChange={(event) => {
              const picked = options.find((option) => option.value === event.target.value)
              if (picked) run(() => decideDuplicate({ month, key: duplicate.key, choice: picked.choice, member: picked.member }))
            }}
          >
            {options.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        ) : (
          <Pill tone="neutral">نفس المودريتور، اتحسبت مرة</Pill>
        )}
      </div>
      <ul className="gz-duplicate__copies">
        {duplicate.copies.map((copy) => (
          <li key={copy.id}>
            <span className="gz-grow">
              {copy.owner || 'من غير متابع'} · {SOURCE_LABEL[copy.source]}
              {copy.done && ' · العملية اتعملت'}
            </span>
            <ConfirmButton
              className="gz-btn gz-btn--ghost gz-btn--sm"
              confirmLabel="متأكد؟ اضغط تاني"
              disabled={pending}
              onClick={() => run(() => removeDuplicateCopy({ month, key: duplicate.key, copy: copy.id }))}
            >
              امسح النسخة دي من الشيت
            </ConfirmButton>
          </li>
        ))}
      </ul>
      {status && (
        <small className="gz-test" data-tone="danger" role="status">
          {status.error}
        </small>
      )}
    </div>
  )
}

export function DuplicateCases({ month, duplicates, members }: Props) {
  if (duplicates.length === 0) return null
  return (
    <Card
      title="الحالات المكررة"
      meta={`${duplicates.length} حالة`}
      help="مريض متسجل أكتر من مرة في شيت الشهر بنفس الاسم والتليفون بيتحسب مرة واحدة. لو كل نسخة متابعاها مودريتور مختلفة، بتتحسب شير لحد ما تختار غير كده. مسح النسخة بينقلها لسلة نوشن، وتقدر ترجعها من هناك خلال 30 يوم."
    >
      <div className="gz-list">
        {duplicates.map((duplicate) => (
          <DuplicateRow key={duplicate.key} month={month} duplicate={duplicate} members={members} />
        ))}
      </div>
    </Card>
  )
}
