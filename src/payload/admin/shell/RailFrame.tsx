'use client'

import { useNav, useWindowInfo } from '@payloadcms/ui'
import { usePathname } from 'next/navigation'
import { useEffect, useState, type ReactNode } from 'react'

import { Icon } from './Icon'
import { isCurrent, isCurrentTab, type NavLink } from './nav-model'
import { TabBar } from './TabBar'
import { useDrawerSwipe } from './useDrawerSwipe'

type Props = {
  links: NavLink[]
  me: { name: string; role: string; initial: string }
  brand: ReactNode
  accountHref: string
  logoutHref: string
  adminRoute: string
}

function RailGroup({ link, pathname }: { link: NavLink; pathname: string }) {
  const current = isCurrent(link, pathname)
  const [open, setOpen] = useState(current)

  useEffect(() => {
    if (current) setOpen(true)
  }, [current])

  if (link.tabs.length < 2) {
    return (
      <a className="gz-rail__link" href={link.href} aria-current={current ? 'page' : undefined}>
        <Icon name={link.icon} />
        <span className="gz-rail__label">{link.label}</span>
        {link.count ? <span className="gz-rail__count">{link.count}</span> : null}
      </a>
    )
  }

  const id = `gz-rail-${link.href.replace(/[^a-z0-9]/gi, '-')}`
  return (
    <div className="gz-rail__group" data-open={open || undefined}>
      <button type="button" className="gz-rail__link" aria-expanded={open} aria-controls={id} data-current={current || undefined} onClick={() => setOpen(!open)}>
        <Icon name={link.icon} />
        <span className="gz-rail__label">{link.label}</span>
        {link.count && !open ? <span className="gz-rail__count">{link.count}</span> : null}
        <Icon name="down" className="gz-rail__chevron" />
      </button>
      <ul id={id} className="gz-rail__sub" hidden={!open}>
        {link.tabs.map((tab) => (
          <li key={tab.href}>
            <a href={tab.href} aria-current={isCurrentTab(tab, pathname) ? 'page' : undefined}>
              {tab.label}
              {tab.count ? <span className="gz-rail__count">{tab.count}</span> : null}
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function RailFrame({ links, me, brand, accountHref, logoutHref, adminRoute }: Props) {
  const { hydrated, navOpen, navRef, setNavOpen, shouldAnimate } = useNav()
  const { breakpoints } = useWindowInfo()
  const pathname = usePathname()
  // The rail is pinned on wide screens; only phones and tablets open and close it.
  const drawer = breakpoints.m
  const open = navOpen || !drawer
  useDrawerSwipe(Boolean(drawer), Boolean(navOpen), setNavOpen)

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
          {drawer && (
            <form className="gz-search" action={`${adminRoute}/search`} role="search">
              <Icon name="search" />
              <input name="q" placeholder="دوّر على عميل، حجز، عملية…" aria-label="بحث" minLength={2} maxLength={80} enterKeyHint="search" />
            </form>
          )}
          <nav className="gz-rail__nav">
            {links.map((link) => (
              <RailGroup key={link.href} link={link} pathname={pathname} />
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
      {drawer && <TabBar links={links} />}
    </>
  )
}
