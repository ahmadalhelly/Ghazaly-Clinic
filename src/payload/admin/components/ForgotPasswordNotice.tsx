import type { ServerProps } from 'payload'

// The server sends no email, so "forgot password" lands back here with who to ask instead.
export function ForgotPasswordNotice({ searchParams }: ServerProps) {
  if (searchParams?.reset !== 'team') return null
  return (
    <p className="gz-notice" role="status">
      نسيت كلمة السر؟ كلّم المالك أو مسؤول الفريق يبعتلك رابط تغيير كلمة السر من صفحة الفريق.
    </p>
  )
}
