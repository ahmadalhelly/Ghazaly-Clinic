import config from '@payload-config'
import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { getPayload } from 'payload'

import { beginEnrollment, gateFor, isTwoFactorOn } from '@/features/two-factor/two-factor-service'

import { enableTwoFactor, verifyCode } from './actions'
import { CodeForm } from './CodeForm'
import { safeNext } from './safe-next'
import styles from './two-factor.module.css'

export const metadata: Metadata = { title: 'التحقق بخطوتين', robots: { index: false, follow: false }, referrer: 'no-referrer' }

type Props = { searchParams: Promise<{ next?: string; setup?: string }> }

const AUTHENTICATOR = {
  android: 'https://play.google.com/store/apps/details?id=com.google.android.apps.authenticator2',
  ios: 'https://apps.apple.com/app/google-authenticator/id388497605',
  authy: 'https://www.authy.com/download/',
}

export default async function TwoFactorPage({ searchParams }: Props) {
  const query = await searchParams
  const next = safeNext(query.next)
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  if (!user || user.collection !== 'users') redirect('/admin/login')

  const gate = await gateFor(payload, user)
  if (gate === 'ended') redirect('/admin')
  const choosing = gate === 'open' && query.setup === '1' && !(await isTwoFactorOn(payload, user.id))
  if (gate === 'open' && !choosing) redirect(next)

  if (gate === 'challenge') {
    return (
      <main className={styles.page}>
        <h1>التحقق بخطوتين</h1>
        <p className={styles.lead}>افتح تطبيق المصادقة على موبايلك واكتب الكود اللي ظاهر للوحة الغزالي.</p>
        <CodeForm action={verifyCode} next={next} allowRecovery submitLabel="ادخل" />
        <a className={styles.link} href="/admin/logout">
          اخرج وادخل بحساب تاني
        </a>
      </main>
    )
  }

  const { secret, qrSvg } = await beginEnrollment(payload, user)
  return (
    <main className={styles.page}>
      <h1>فعّل التحقق بخطوتين</h1>
      <p className={styles.lead}>{choosing ? 'يحمي حسابك إذا عرف أحد كلمة السر.' : 'مطلوب لكل حسابات اللوحة.'}</p>
      <ol className={styles.steps}>
        <li>
          حمّل تطبيق Google Authenticator (
          <a href={AUTHENTICATOR.android} target="_blank" rel="noopener noreferrer">
            أندرويد
          </a>
          {' · '}
          <a href={AUTHENTICATOR.ios} target="_blank" rel="noopener noreferrer">
            آيفون
          </a>
          ) أو تطبيق{' '}
          <a href={AUTHENTICATOR.authy} target="_blank" rel="noopener noreferrer">
            Authy
          </a>
          .
        </li>
        <li>سجّل حسابك في التطبيق: حساب Google في Google Authenticator، أو رقم موبايلك في Authy. التسجيل يحفظ الأكواد لو غيّرت موبايلك.</li>
        <li>من داخل التطبيق اختر إضافة حساب، ثم امسح الكود التالي.</li>
        <li>اكتب الأرقام الستة اللي هتظهر في التطبيق واضغط «فعّل».</li>
      </ol>
      <div className={styles.qr} dangerouslySetInnerHTML={{ __html: qrSvg }} />
      <p className={styles.hint}>لو مش قادر تصوّر، اكتب المفتاح ده في التطبيق:</p>
      <p className={styles.secret}>{secret.replace(/(.{4})/g, '$1 ').trim()}</p>
      <CodeForm action={enableTwoFactor} next={next} allowRecovery={false} submitLabel="فعّل" />
      <a className={styles.link} href="/admin/logout">
        اخرج
      </a>
    </main>
  )
}
