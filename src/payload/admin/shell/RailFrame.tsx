'use client'

import { useNav, useWindowInfo } from '@payloadcms/ui'
import { usePathname } from 'next/navigation'
import type { ReactNode } from 'react'

import { Icon } from './Icon'
import type { NavGroup, NavLink } from './nav-model'
import { TabBar } from './TabBar'

type Props = {
  groups: NavGroup[]
  me: { name: string; role: string; initial: string }
  brand: ReactNode
  logoutHref: string
}

function isCurrent(link: NavLink, pathname: string) {
  return link.exact ? pathname === link.href : pathname === link.href || pathname.startsWith(`${link.href}/`)
}

export function RailFrame({ groups, me, brand, logoutHref }: Props) {
  const { hydrated, navOpen, navRef, shouldAnimate } = useNav()
  const { breakpoints } = useWindowInfo()
  const pathname = usePathname()
  // The rail is pinned on wide screens; only phones and tablets open and close it.
  const open = navOpen || !breakpoints.m
  const classes = ['nav', 'gz-rail', open && 'nav--nav-open', shouldAnimate && 'nav--nav-animate', hydrated && 'nav--nav-hydrated']

  return (
    <>
      <aside className={classes.filter(Boolean).join(' ')} inert={!open} aria-label="القائمة الرئيسية">
        <div className="nav__scroll gz-rail__scroll" ref={navRef}>
          {brand}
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
            <span className="gz-me__text">
              <b>{me.name}</b>
              <small>{me.role}</small>
            </span>
            <a className="gz-icon-btn" href={logoutHref} aria-label="تسجيل الخروج" title="تسجيل الخروج">
              <Icon name="logout" />
            </a>
          </div>
        </div>
      </aside>
      {breakpoints.s && <TabBar groups={groups} isCurrent={isCurrent} />}
    </>
  )
}
