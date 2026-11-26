import Link from 'next/link'

import styles from './status-page.module.css'

export default function NotFound() {
  return (
    <main className={styles.page}>
      <p className={`serif ltr ${styles.code}`}>404</p>
      <h1>الصفحة دي مش موجودة</h1>
      <p>يمكن اللينك اتغير أو اتكتب غلط.</p>
      <Link className={styles.link} href="/">
        ارجع للصفحة الرئيسية
      </Link>
    </main>
  )
}
