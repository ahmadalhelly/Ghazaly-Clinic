'use client'

import { useNav, useWindowInfo } from '@payloadcms/ui'
import { usePathname } from 'next/navigation'
import { useEffect, type ReactNode } from 'react'

import { Icon } from './Icon'
import type { NavGroup, NavLink } from './nav-model'
import { TabBar } from './TabBar'

type Props = {
  groups: NavGroup[]
  me: { name: string; role: string; initial: string }
  brand: ReactNode
  accountHref: string
  logoutHref: string
}

const within = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`)

function isCurrent(link: NavLink, pathname: string) {
  if (link.exact) return pathname === link.href
  return within(pathname, link.href) || link.also.some((href) => within(pathname, href))
}

export function RailFrame({ groups, me, brand, accountHref, logoutHref }: Props) {
  const { hydrated, navOpen, navRef, setNavOpen, shouldAnimate } = useNav()
  const { breakpoints } = useWindowInfo()
  const pathname = usePathname()
  // The rail is pinned on wide screens; only phones and tablets open and close it.
  const drawer = breakpoints.m
  const open = navOpen || !drawer

  useEffect(() => {
    if (drawer) setNavOpen(false)
  }, [pathname, drawer, setNavOpen])

  useEffect(() => {
    if (!drawer || !navOpen) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setNavOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [drawer, navOpen, setNavOpen])
  const classes = ['nav', 'gz-rail', open && 'nav--nav-open', shouldAnimate && 'nav--nav-animate', hydrated && 'nav--nav-hydrated']

  return (
    <>
      {drawer && navOpen && <button type="button" className="gz-scrim" aria-label="اقفل القائمة" onClick={() => setNavOpen(false)} />}
      <aside className={classes.filter(Boolean).join(' ')} inert={!open} aria-label="القائمة الرئيسية">
        <div className="nav__scroll gz-rail__scroll" ref={navRef}>
          <div className="gz-rail__top">
            {brand}
            {drawer && (
              <button type="button" className="gz-icon-btn" aria-label="اقفل القائمة" onClick={() => setNavOpen(false)}>
                <Icon name="x" />
              </button>
            )}
          </div>
          <nav className="gz-rail__nav">
            {groups.map((group) => (
              <div key={group.title} className="gz-rail__group">
                <p className="gz-rail__title">{group.title}</p>
                {group.links.map((link) => (
                  <a key={link.href} className="gz-rail__link" href={link.href} aria-current={isCurrent(link, pathname) ? 'page' : undefined}>
                    <Icon name={link.icon} />
                    <span>{link.label}</span>
                    {link.count ? <span className="gz-rail__count">{link.count}</span> : null}
                  </a>
                ))}
              </div>
            ))}
          </nav>
          <div className="gz-me">
            <span className="gz-avatar" aria-hidden="true">
              {me.initial}
            </span>
            <a className="gz-me__text" href={accountHref}>
              <b>{me.name}</b>
              <small>{me.role}</small>
            </a>
            <a className="gz-icon-btn" href={logoutHref} aria-label="تسجيل الخروج" title="تسجيل الخروج">
              <Icon name="logout" />
            </a>
          </div>
        </div>
      </aside>
      {drawer && <TabBar groups={groups} isCurrent={isCurrent} />}
    </>
  )
}
