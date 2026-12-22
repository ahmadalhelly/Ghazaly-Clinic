import type { ReelPlacement } from '@/domain/reel'
import { BookingCard } from '@/features/booking/BookingCard'
import { BranchesSection } from '@/features/branches/BranchesSection'
import { CustomSectionView } from '@/features/custom-sections/CustomSectionView'
import { loadHomeSections } from '@/features/custom-sections/load-sections'
import { hasProfile } from '@/features/doctor/doctor-profile'
import { DoctorSection } from '@/features/doctor/DoctorSection'
import { HeroSection } from '@/features/hero/HeroSection'
import { loadReels } from '@/features/reels/load-reels'
import { ReelsSection } from '@/features/reels/ReelsSection'
import { ReelStrip } from '@/features/reels/ReelStrip'
import { loadCases } from '@/features/results/load-cases'
import { ResultsSection } from '@/features/results/ResultsSection'
import { SpecialtiesSection } from '@/features/specialties/SpecialtiesSection'
import { DOCTOR_PHOTOS } from '@/lib/clinic-images'
import { toPicture } from '@/lib/media'
import type { Home } from '@/payload-types'

import { loadChrome } from './load-chrome'

type SectionKey = NonNullable<Home['sections']>[number]['section']

const DEFAULT_ORDER: SectionKey[] = ['hero', 'counters', 'specialties', 'reels', 'results', 'doctor', 'branches']

function visibleSections(home: Home): Set<SectionKey> {
  const rows = home.sections?.length ? home.sections : DEFAULT_ORDER.map((section) => ({ section, visible: true }))
  return new Set(rows.filter((row) => row.visible !== false).map((row) => row.section))
}

function orderedSections(home: Home): SectionKey[] {
  const rows = home.sections?.length ? home.sections.map((row) => row.section) : DEFAULT_ORDER
  return [...new Set(rows)]
}

export default async function HomePage() {
  const [{ settings, appearance, home, noor, branches, specialties }, reels, results] = await Promise.all([loadChrome(), loadReels(), loadCases()])
  const custom = await loadHomeSections(settings.whatsapp)
  const shown = visibleSections(home)
  const sound = home.dial?.sound !== false
  const headings = home.headings
  const whatsappDigits = settings.whatsapp.replace(/\D/g, '')
  const placedIn = (placement: ReelPlacement) => reels.filter((reel) => reel.placements.includes(placement))
  const videoReels = placedIn('videos')
  const specialtyReels = Object.fromEntries(
    specialties.map((specialty) => [
      specialty.id,
      <ReelStrip
        key={specialty.id}
        title="فيديوهات عن العملية"
        reels={reels.filter((reel) => reel.specialtyId === specialty.id && reel.placements.includes('specialty'))}
      />,
    ]),
  )

  const render: Partial<Record<SectionKey, () => React.ReactNode>> = {
    specialties: () => (
      <SpecialtiesSection
        key="specialties"
        heading={headings?.specialties}
        specialties={specialties}
        whatsapp={settings.whatsapp}
        showSound={sound}
        extras={specialtyReels}
      />
    ),
    reels: () => videoReels.length > 0 && <ReelsSection key="reels" heading={headings?.reels} reels={videoReels} showSound={sound} />,
    results: () => (
      <ResultsSection
        key="results"
        heading={headings?.results}
        gateText={home.resultsGateText ?? ''}
        results={results}
        showSound={sound}
        videos={placedIn('results').length > 0 ? <ReelStrip title="فيديوهات النتائج" reels={placedIn('results')} /> : undefined}
      />
    ),
    doctor: () => (
      <DoctorSection
        key="doctor"
        photo={toPicture(home.doctor?.photo, DOCTOR_PHOTOS.office)}
        name={home.doctor?.name ?? ''}
        role={home.doctor?.role ?? ''}
        eyebrow={home.doctor?.eyebrow ?? ''}
        title={home.doctor?.title ?? ''}
        text={home.doctor?.text ?? ''}
        quote={home.doctor?.quote ?? ''}
        facts={(home.doctor?.facts ?? []).map((fact) => ({ label: fact.label, value: fact.value }))}
        slogan={(settings.slogan ?? '').split(',').at(-1)?.trim() ?? ''}
        hasPage={hasProfile(home)}
        videos={<ReelStrip title="فيديوهات مع الدكتور" reels={placedIn('doctor')} />}
      />
    ),
    branches: () => (
      <BranchesSection
        key="branches"
        heading={headings?.branches}
        branches={branches}
        vip={
          home.vip?.enabled && home.vip.title
            ? {
                title: home.vip.title,
                text: home.vip.text ?? '',
                ctaLabel: home.vip.ctaLabel ?? 'كلمنا على واتساب',
                href: `https://wa.me/${whatsappDigits}${home.vip.whatsappMessage ? `?text=${encodeURIComponent(home.vip.whatsappMessage)}` : ''}`,
              }
            : null
        }
      />
    ),
  }

  const customAfter = (key: SectionKey) =>
    custom
      .filter((section) => section.anchor === key)
      .map((section) => <CustomSectionView key={`custom-${section.id}`} section={section} showSound={sound} />)

  const hero = home.hero
  return (
    <>
      {shown.has('hero') && (
        <HeroSection
          eyebrow={hero?.eyebrow ?? ''}
          title={hero?.title ?? ''}
          slogan={settings.slogan ?? ''}
          text={hero?.text ?? ''}
          bookLabel={hero?.primaryCta ?? 'احجز استشارتك'}
          noorLabel={noor.enabledOnSite !== false ? (hero?.secondaryCta ?? null) : null}
          stats={
            shown.has('counters')
              ? (home.counters ?? [])
                  .filter((counter) => counter.visible !== false)
                  .map((counter) => ({ value: counter.value, suffix: counter.suffix ?? '', label: counter.label }))
              : []
          }
          photo={toPicture(hero?.background, { ...DOCTOR_PHOTOS.banner, focus: '84% 50%' })}
          motion={appearance.motion !== false}
          bookingCard={branches.length > 0 ? <BookingCard /> : null}
        />
      )}
      {customAfter('hero')}
      {orderedSections(home)
        .filter((key) => key !== 'hero')
        .flatMap((key) => [shown.has(key) ? render[key]?.() : null, ...customAfter(key)])}
    </>
  )
}
