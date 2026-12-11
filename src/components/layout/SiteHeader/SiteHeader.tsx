import Image from 'next/image'

import { Button } from '@/components/ui/Button/Button'
import { Icon } from '@/components/ui/Icon'
import type { Picture } from '@/domain/media'

import { BrandLink } from './BrandLink'
import styles from './SiteHeader.module.css'
import { ThemeToggle } from './ThemeToggle'

export type NavLink = { href: string; label: string }

type Props = {
  brand: string
  logos: { light: Picture; dark: Picture }
  links: NavLink[]
  showThemeToggle: boolean
  showNoor: boolean
  showAdmin: boolean
}

export function SiteHeader({ brand, logos, links, showThemeToggle, showNoor, showAdmin }: Props) {
  return (
    <header className={styles.head}>
      <div className="wrap">
        <nav className={`glass ${styles.nav}`} aria-label="القائمة الرئيسية" data-staff={showAdmin || undefined}>
          <BrandLink className={styles.brand} label={`${brand}، الصفحة الرئيسية`}>
            <Image className="only-light" src={logos.light.src} alt="" width={logos.light.width} height={logos.light.height} priority />
            <Image className="only-dark" src={logos.dark.src} alt="" width={logos.dark.width} height={logos.dark.height} priority />
            <span className={styles.name}>
              <b>{brand}</b>
              <small className="ltr">PLASTIC SURGEON</small>
            </span>
          </BrandLink>
          <div className={styles.links}>
            {links.map((link) => (
              <a key={link.href} href={link.href}>
                {link.label}
              </a>
            ))}
          </div>
          <div className={styles.tools}>
            {showAdmin && (
              <a className={styles.admin} href="/admin" aria-label="لوحة التحكم">
                <Icon name="grid" size={17} />
                <span>لوحة التحكم</span>
              </a>
            )}
            {showThemeToggle && <ThemeToggle />}
            <a className={`ltr ${styles.lang}`} href="#top" data-toast="en" lang="en">
              EN
            </a>
            {showNoor && (
              <Button
                variant="glass"
                small
                label="ابدأ رحلتك"
                className={styles.journey}
                icon={<span className={styles.dot} aria-hidden="true" />}
                data-noor=""
              />
            )}
            <Button variant="book" small label="احجز استشارتك" className={styles.book} data-book="" />
          </div>
        </nav>
      </div>
    </header>
  )
}
