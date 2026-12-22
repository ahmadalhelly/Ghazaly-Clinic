import type { Metadata } from 'next'

import { findOpenInvite } from '@/features/invites/accept-invite'
import { CLINIC_TIME_ZONE } from '@/lib/dates'

import { joinTeam } from './actions'
import styles from './join.module.css'

export const metadata: Metadata = { title: 'انضم لفريق اللوحة', robots: { index: false, follow: false }, referrer: 'no-referrer' }

const lastDay = new Intl.DateTimeFormat('ar-EG-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', timeZone: CLINIC_TIME_ZONE })

const PROBLEM: Record<string, string> = {
  form: 'راجع البيانات: الاسم حرفين على الأقل، وإيميل صحيح، وكلمة سر 10 حروف على الأقل ومتطابقة في الخانتين.',
  taken: 'الإيميل ده عليه حساب بالفعل. سجّل دخول بيه، أو استخدم إيميل تاني.',
  closed: 'الدعوة دي خلصت أو اتقفلت. اطلب رابط جديد.',
  busy: 'محاولات كتير من نفس الجهاز. جرّب بعد ساعة.',
}

type Props = { params: Promise<{ token: string }>; searchParams: Promise<{ problem?: string }> }

export default async function JoinPage({ params, searchParams }: Props) {
  const [{ token }, { problem }] = await Promise.all([params, searchParams])
  const invite = await findOpenInvite(token)

  if (!invite) {
    return (
      <main className={styles.page}>
        <h1>الرابط ده مش شغال</h1>
        <p className={styles.lead}>ممكن يكون انتهى أو اتقفل أو اتكتب غلط. اطلب من مسؤول اللوحة رابط جديد.</p>
      </main>
    )
  }

  const message = problem ? PROBLEM[problem] : undefined
  return (
    <main className={styles.page}>
      <h1>أهلًا بيك في فريق الغزالي</h1>
      <p className={styles.lead}>
        الدعوة دي لـ «{invite.label}» بدور «{invite.roleName}». اعمل حسابك وبعدها سجّل دخول على اللوحة.
        {invite.accessUntil && ` الحساب مؤقت، وآخر يوم ليه ${lastDay.format(new Date(Date.parse(invite.accessUntil) - 1))}.`}
      </p>
      {message && (
        <p className={styles.problem} role="alert">
          {message}
        </p>
      )}
      <form action={joinTeam} className={styles.form}>
        <input type="hidden" name="token" value={token} />
        <label>
          الاسم
          <input name="name" required minLength={2} maxLength={80} autoComplete="name" />
        </label>
        <label>
          الإيميل
          <input name="email" type="email" required maxLength={200} autoComplete="email" className={styles.ltr} />
        </label>
        <label>
          كلمة السر
          <input name="password" type="password" required minLength={10} maxLength={200} autoComplete="new-password" />
        </label>
        <label>
          اكتبها تاني
          <input name="confirm" type="password" required minLength={10} maxLength={200} autoComplete="new-password" />
        </label>
        <button className={styles.submit} type="submit">
          اعمل الحساب
        </button>
      </form>
      <p className={styles.hint}>كلمة السر 10 حروف على الأقل. ما تستخدمش نفس كلمة سر حساب تاني.</p>
    </main>
  )
}
