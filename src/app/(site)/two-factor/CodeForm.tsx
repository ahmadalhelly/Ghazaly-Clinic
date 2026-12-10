'use client'

import { useActionState } from 'react'

import type { TwoFactorState } from './actions'
import styles from './two-factor.module.css'

const PROBLEM = {
  code: 'الكود مش صح أو خلص وقته. اكتب الكود اللي ظاهر دلوقتي في التطبيق.',
  busy: 'محاولات كتير. استنى ربع ساعة وجرّب تاني.',
} as const

type Props = {
  action: (state: TwoFactorState, formData: FormData) => Promise<TwoFactorState>
  next: string
  allowRecovery: boolean
  submitLabel: string
}

export function CodeForm({ action, next, allowRecovery, submitLabel }: Props) {
  const [state, submit, pending] = useActionState(action, {})

  if (state.codes) {
    return (
      <>
        <p className={styles.lead}>
          اتفعّل. دي أكواد طوارئ تدخل بيها لو الموبايل ضاع، كل كود يشتغل مرة واحدة. احفظها دلوقتي في مكان أمين، مش هتظهر تاني.
        </p>
        <ul className={styles.codes}>
          {state.codes.map((recovery) => (
            <li key={recovery}>{recovery}</li>
          ))}
        </ul>
        <a className={`${styles.submit} ${styles.done}`} href={next}>
          حفظتها، كمّل للوحة
        </a>
      </>
    )
  }

  return (
    <form action={submit} className={styles.form}>
      {state.problem && (
        <p className={styles.problem} role="alert">
          {PROBLEM[state.problem]}
        </p>
      )}
      <input type="hidden" name="next" value={next} />
      <label>
        {allowRecovery ? 'الكود من التطبيق، أو كود طوارئ' : 'الكود من التطبيق'}
        <input
          name="code"
          required
          minLength={6}
          maxLength={20}
          autoComplete="one-time-code"
          inputMode={allowRecovery ? 'text' : 'numeric'}
          className={styles.ltr}
          autoFocus
        />
      </label>
      <button className={styles.submit} type="submit" disabled={pending}>
        {submitLabel}
      </button>
    </form>
  )
}
