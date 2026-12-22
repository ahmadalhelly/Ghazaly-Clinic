import type { ReactNode } from 'react'

import { AdPixel } from '@/components/layout/AdPixel/AdPixel'
import { BackToTop } from '@/components/layout/BackToTop/BackToTop'
import { BottomNav, type Tab } from '@/components/layout/BottomNav/BottomNav'
import { SiteFooter } from '@/components/layout/SiteFooter/SiteFooter'
import { SiteHeader, type NavLink } from '@/components/layout/SiteHeader/SiteHeader'
import { StaffDoor } from '@/components/layout/StaffDoor/StaffDoor'
import { ToastHost } from '@/components/layout/Toast/ToastHost'
import { DialFeedback } from '@/components/ui/Dial/DialFeedback'
import { loadArticles } from '@/features/articles/load-articles'
import { BookingProvider } from '@/features/booking/BookingProvider'
import { loadFooterPages } from '@/features/custom-sections/load-sections'
import { NoorSheet } from '@/features/noor/NoorSheet'
import { isStaffVisitor } from '@/features/staff/is-staff-visitor'
import { VisitTracker } from '@/features/visits/VisitTracker'
import { getMarketing } from '@/payload/content'

import { loadChrome } from './load-chrome'

const NAV: NavLink[] = [
  { href: '/#procedures', label: 'التخصصات' },
  { href: '/#videos', label: 'فيديوهات' },
  { href: '/#results', label: 'النتائج' },
  { href: '/#doctor', label: 'عن الدكتور' },
  { href: '/#branches', label: 'الفروع' },
]

const TABS_START: Tab[] = [
  { id: 'top', label: 'الرئيسية', icon: 'home' },
  { id: 'procedures', label: 'التخصصات', icon: 'grid' },
]

const TABS_END: Tab[] = [
  { id: 'results', label: 'النتائج', icon: 'star' },
  { id: 'branches', label: 'الفروع', icon: 'pin' },
]

const lines = (text: string | null | undefined) =>
  (text ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

export default async function PublicLayout({ children }: { children: ReactNode }) {
  const [{ settings, appearance, home, noor, branches, specialties, logos, socials }, footerPages, articles, staff, marketing] = await Promise.all([
    loadChrome(),
    loadFooterPages(),
    loadArticles(),
    isStaffVisitor(),
    getMarketing(),
  ])
  const showNoor = noor.enabledOnSite !== false
  const pixelId = marketing.metaPixelId?.trim()
  const brand = 'د. محمد الغزالي'

  return (
    <BookingProvider branches={branches} procedures={specialties.map((specialty) => specialty.name)} whatsapp={settings.whatsapp}>
      <div className="site">
        <SiteHeader brand={brand} logos={logos} links={NAV} showThemeToggle={appearance.showThemeToggle !== false} showNoor={showNoor} />
        <main>{children}</main>
        <SiteFooter
          question={home.footerQuestion ?? 'عندك سؤال قبل ما تحجز؟'}
          text={home.footerText ?? ''}
          showNoor={showNoor}
          doctorTitle={settings.doctorTitle ?? ''}
          brand={brand}
          logos={logos}
          branches={branches}
          phone={settings.phone ?? null}
          whatsapp={settings.whatsapp}
          socials={socials}
          pages={articles.length > 0 ? [{ href: '/articles', label: 'المقالات' }, ...footerPages] : footerPages}
        />
        <BottomNav start={TABS_START} end={TABS_END} />
        <BackToTop />
        {staff && <StaffDoor />}
      </div>
      {showNoor && (
        <NoorSheet
          greeting={noor.greeting ?? ''}
          consent={lines(noor.consentText)}
          questions={(noor.suggestedQuestions ?? []).map((entry) => entry.question)}
          whatsapp={settings.whatsapp}
          knowledge={{
            canBook: noor.canBook !== false,
            specialties: specialties.map((specialty) => ({
              name: specialty.name,
              summary: specialty.summary,
              procedures: specialty.procedures.map((procedure) => procedure.title),
            })),
            branches: branches.map((branch) => ({
              name: branch.name,
              place: branch.place,
              daysLabel: branch.daysLabel,
              hours: branch.hours,
              fee: branch.consultationFee,
              online: branch.id === 'online',
            })),
          }}
        />
      )}
      <ToastHost />
      <VisitTracker />
      {pixelId && !staff && <AdPixel pixelId={pixelId} events={marketing.events ?? []} />}
      <DialFeedback sound={home.dial?.sound !== false} haptics={home.dial?.haptics !== false} />
    </BookingProvider>
  )
}
