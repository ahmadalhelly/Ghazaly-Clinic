import type { Metadata } from 'next'

import { getMaintenanceState } from '@/features/maintenance/load-maintenance-state'

import styles from './maintenance.module.css'

export const metadata: Metadata = { title: 'راجعين قريب', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

const untilFormatter = new Intl.DateTimeFormat('ar-EG-u-nu-latn', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  hour: 'numeric',
  minute: '2-digit',
  timeZone: 'Africa/Cairo',
})

export default async function MaintenancePage() {
  const state = await getMaintenanceState()
  const whatsappLink = `https://wa.me/${state.whatsapp.replace(/\D/g, '')}`

  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <p className={styles.slogan}>Be Natural, Be True</p>
        <h1>راجعين قريب</h1>
        {state.message && <p>{state.message}</p>}
        {state.until && <p className={styles.until}>متوقع نرجع {untilFormatter.format(new Date(state.until))}</p>}
        {state.showWhatsapp && state.whatsapp && (
          <a className={styles.whatsapp} href={whatsappLink} rel="noopener">
            احجز على واتساب
          </a>
        )}
      </div>
    </main>
  )
}
