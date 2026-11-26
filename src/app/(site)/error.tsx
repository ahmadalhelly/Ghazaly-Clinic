'use client'

import styles from './status-page.module.css'

export default function SiteError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className={styles.page}>
      <h1>حصلت مشكلة</h1>
      <p>جرّب تاني بعد شوية. لو المشكلة فضلت، كلمنا على واتساب.</p>
      <button type="button" className={styles.link} onClick={reset}>
        جرّب تاني
      </button>
    </main>
  )
}
