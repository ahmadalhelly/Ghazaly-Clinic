import type { Metadata } from 'next'

import { findConsentRequest } from '@/features/consent/consent-service'

import { submitConsent } from './actions'
import styles from './consent.module.css'

export const metadata: Metadata = { title: 'موافقة نشر الصور', robots: { index: false, follow: false } }

type Props = { params: Promise<{ token: string }>; searchParams: Promise<{ done?: string }> }

export default async function ConsentPage({ params, searchParams }: Props) {
  const { token } = await params
  const { done } = await searchParams
  const request = await findConsentRequest(token)

  if (!request) {
    return (
      <main className={styles.page}>
        <h1>اللينك ده مش شغال</h1>
        <p>ممكن يكون انتهى أو اتكتب غلط. كلمنا على واتساب ونبعتلك لينك جديد.</p>
      </main>
    )
  }

  if (done) {
    return (
      <main className={styles.page}>
        <h1>شكراً لك</h1>
        <p>{done === 'grant' ? 'وصلتنا موافقتك. تقدر تسحبها في أي وقت من نفس اللينك.' : 'تمام، الصور مش هتتنشر.'}</p>
      </main>
    )
  }

  return (
    <main className={styles.page}>
      <h1>موافقة على نشر صور قبل وبعد</h1>
      <p>
        مركز د. محمد الغزالي بيطلب موافقتك على نشر الصور دي على موقع المركز
        {request.procedureTitle && ` في صفحة ${request.procedureTitle}`}. الصور بتتنشر من غير اسمك أو أي بيانات تعرّف بيك.
      </p>
      <div className={styles.photos}>
        {request.photos.before && <img src={`/consent/${token}/photo/before`} alt="قبل" />}
        {request.photos.after && <img src={`/consent/${token}/photo/after`} alt="بعد" />}
      </div>
      <form action={submitConsent} className={styles.actions}>
        <input type="hidden" name="token" value={token} />
        {request.status === 'pending' && (
          <button className={styles.primary} type="submit" name="answer" value="grant">
            موافق على النشر
          </button>
        )}
        {(request.status === 'pending' || request.status === 'granted') && (
          <button className={styles.secondary} type="submit" name="answer" value="revoke">
            {request.status === 'granted' ? 'اسحب موافقتي' : 'مش موافق'}
          </button>
        )}
      </form>
      {request.status === 'granted' && <p className={styles.note}>إنت موافق حالياً على النشر.</p>}
    </main>
  )
}
