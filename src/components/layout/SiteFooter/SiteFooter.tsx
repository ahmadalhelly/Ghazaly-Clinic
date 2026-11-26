import Image from 'next/image'
import Link from 'next/link'

import { Button } from '@/components/ui/Button/Button'
import { Icon } from '@/components/ui/Icon'
import type { Branch } from '@/domain/branch'
import type { Picture } from '@/domain/media'

import { MiniMap } from './MiniMap'
import styles from './SiteFooter.module.css'
import type { Social } from './social-links'

type Props = {
  question: string
  text: string
  showNoor: boolean
  doctorTitle: string
  brand: string
  logos: { light: Picture; dark: Picture }
  branches: Branch[]
  phone: string | null
  whatsapp: string
  socials: Social[]
  pages: { href: string; label: string }[]
}

const digits = (number: string) => number.replace(/\D/g, '')

// Egyptian numbers are shown the way people say them: 0104 437 8856.
function localNumber(number: string): string {
  const local = digits(number).replace(/^20(?=1\d{9}$)/, '0')
  return /^01\d{9}$/.test(local) ? `${local.slice(0, 4)} ${local.slice(4, 7)} ${local.slice(7)}` : number
}

export function SiteFooter({ question, text, showNoor, doctorTitle, brand, logos, branches, phone, whatsapp, socials, pages }: Props) {
  const whatsappLink = `https://wa.me/${digits(whatsapp)}`
  return (
    <>
      <section className={styles.ask} aria-label="أسئلة قبل الحجز">
        <span className={styles.glow} aria-hidden="true" />
        <div className={`wrap ${styles.askInner}`}>
          <h2>{question}</h2>
          {text && <p>{text}</p>}
          <div className={styles.acts}>
            {showNoor && <Button variant="ink" label="اسأل نور" data-noor="" />}
            <Button variant="glass" label="واتساب العيادة" href={whatsappLink} />
            <Button variant="book" label="احجز استشارتك" data-book="" />
          </div>
        </div>
      </section>

      <footer className={styles.foot}>
        <div className={`wrap ${styles.footInner}`}>
          <div className={styles.cols}>
            <div>
              <Image
                className={`only-light ${styles.logo}`}
                src={logos.light.src}
                alt={logos.light.alt}
                width={logos.light.width}
                height={logos.light.height}
              />
              <Image
                className={`only-dark ${styles.logo}`}
                src={logos.dark.src}
                alt={logos.dark.alt}
                width={logos.dark.width}
                height={logos.dark.height}
              />
              <span className={styles.key}>{doctorTitle}</span>
            </div>

            {branches.length > 0 && (
              <div className={styles.branches}>
                <span className={styles.key}>الفروع</span>
                <div className={styles.mapCards}>
                  {branches.map((branch) =>
                    branch.mapUrl ? (
                      <a key={branch.id} className={styles.mapCard} href={branch.mapUrl} target="_blank" rel="noopener noreferrer">
                        <span className={styles.mapFrame}>
                          <MiniMap branch={branch.id} />
                          <span className={styles.pin} aria-hidden="true" />
                        </span>
                        <span className={styles.mapMeta}>
                          <b>{branch.name}</b>
                          <small>{branch.place}</small>
                        </span>
                      </a>
                    ) : (
                      <button key={branch.id} type="button" className={styles.mapCard} data-book="" data-book-branch={branch.id}>
                        <span className={`${styles.mapFrame} ${styles.online}`}>
                          <span className={styles.onlineIcon}>
                            <Icon name="video" size={22} stroke={1.4} />
                          </span>
                          <span className={styles.onlineDot} aria-hidden="true" />
                        </span>
                        <span className={styles.mapMeta}>
                          <b>{branch.name}</b>
                          <small>{branch.place}</small>
                        </span>
                      </button>
                    ),
                  )}
                </div>
              </div>
            )}

            <div>
              <span className={styles.key}>تواصل</span>
              {phone && (
                <a className={styles.contact} href={`tel:+${digits(phone)}`}>
                  <span className={styles.round}>
                    <Icon name="phone" />
                  </span>
                  <span>
                    <small>اتصال</small>
                    <span className={styles.number}>{localNumber(phone)}</span>
                  </span>
                </a>
              )}
              <a className={styles.contact} href={whatsappLink} target="_blank" rel="noopener noreferrer">
                <span className={styles.round}>
                  <Icon name="whatsapp" />
                </span>
                <span>
                  <small>واتساب</small>
                  <span className={styles.number}>{localNumber(whatsapp)}</span>
                </span>
              </a>
            </div>

            {socials.length > 0 && (
              <div>
                <span className={styles.key}>تابعنا</span>
                <div className={styles.socials}>
                  {socials.map((social) => (
                    <a
                      key={social.key}
                      className={styles.round}
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={social.label}
                    >
                      <Icon name={social.key} />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className={styles.base}>
            <span>© {brand} لجراحات التجميل</span>
            <span className={styles.legal}>
              {pages.map((page) => (
                <Link key={page.href} href={page.href}>
                  {page.label}
                </Link>
              ))}
              <Link href="/privacy">سياسة الخصوصية</Link>
              <Link href="/terms">الشروط</Link>
            </span>
          </div>
        </div>
      </footer>
    </>
  )
}
