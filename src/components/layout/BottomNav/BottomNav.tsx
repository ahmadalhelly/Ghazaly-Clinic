'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'

import { Icon, type IconName } from '@/components/ui/Icon'

import styles from './BottomNav.module.css'

export type Tab = { id: string; label: string; icon: IconName }

// Phones only: on the home page the tab of the section in view lights up; elsewhere tabs lead back to it.
// The raised button in the middle books.
export function BottomNav({ start, end }: { start: Tab[]; end: Tab[] }) {
  const pathname = usePathname()
  const isHome = pathname === '/'
  const [inView, setInView] = useState(start[0]?.id)
  const active = isHome ? inView : pathname.startsWith('/procedures') ? 'procedures' : undefined

  useEffect(() => {
    if (!isHome) return
    const ids = [...start, ...end].map((tab) => tab.id)
    const sections = ids.flatMap((id) => document.getElementById(id) ?? [])
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setInView(entry.target.id)
      },
      { rootMargin: '-45% 0px -50% 0px' },
    )
    sections.forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [start, end, isHome])

  const link = (tab: Tab) => (
    <a key={tab.id} className={styles.tab} href={isHome ? `#${tab.id}` : `/#${tab.id}`} aria-current={tab.id === active ? 'location' : undefined}>
      <Icon name={tab.icon} size={22} stroke={1.4} />
      {tab.label}
    </a>
  )

  return (
    <nav className={`glass-strong ${styles.bar}`} aria-label="التنقل السريع">
      {start.map(link)}
      <a className={`${styles.tab} ${styles.book}`} href="#top" data-book="">
        <span className={styles.orb}>
          <Icon name="calendarPlus" size={22} />
        </span>
        احجز
      </a>
      {end.map(link)}
    </nav>
  )
}
