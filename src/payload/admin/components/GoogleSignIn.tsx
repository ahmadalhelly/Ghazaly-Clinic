import type { ServerProps } from 'payload'

import { loadGoogleSettings } from '@/features/google-account/google-client'

const ERROR_TEXT: Record<string, string> = {
  unknown: 'الإيميل ده مش متسجل في فريق اللوحة. اطلب من المالك يضيفه الأول.',
  failed: 'الدخول بجوجل ما كملش. جرّب تاني.',
  off: 'الدخول بجوجل مقفول دلوقتي.',
}

export async function GoogleSignIn({ searchParams }: ServerProps) {
  const settings = await loadGoogleSettings()
  const error = ERROR_TEXT[String(searchParams?.google ?? '')]
  if (!settings?.signInEnabled) return error ? <p className="gz-notice">{error}</p> : null

  return (
    <div className="gz-google">
      {error && (
        <p className="gz-notice" role="alert">
          {error}
        </p>
      )}
      <a className="gz-button" data-variant="ghost" href="/api/google/sign-in">
        الدخول بحساب جوجل
      </a>
    </div>
  )
}
