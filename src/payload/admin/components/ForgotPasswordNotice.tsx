import type { ServerProps } from 'payload'

import { ENDED_MESSAGE } from '../../hooks/suspend-member'

// The server sends no email, so "forgot password" lands back here with who to ask instead. A temporary account lands here when its time is up.
export function ForgotPasswordNotice({ searchParams }: ServerProps) {
  if (searchParams?.ended === '1') {
    return (
      <p className="gz-notice" role="status">
        {ENDED_MESSAGE}
      </p>
    )
  }
  if (searchParams?.reset !== 'team') return null
  return (
    <p className="gz-notice" role="status">
      نسيت كلمة السر؟ كلّم المالك أو مسؤول الفريق يبعتلك رابط تغيير كلمة السر من صفحة الفريق.
    </p>
  )
}
