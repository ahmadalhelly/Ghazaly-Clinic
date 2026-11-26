import { cache } from 'react'

import { socialLinks } from '@/components/layout/SiteFooter/social-links'
import { loadBranches } from '@/features/booking/load-branches'
import { loadSpecialties } from '@/features/specialties/load-specialties'
import { LOGOS } from '@/lib/clinic-images'
import { toPicture } from '@/lib/media'
import { getAppearance, getHome, getNoor, getSiteSettings } from '@/payload/content'

// Everything the header, footer, booking sheet and Noor share, read once per request.
export const loadChrome = cache(async () => {
  const [settings, appearance, home, noor, booking, specialties] = await Promise.all([
    getSiteSettings(),
    getAppearance(),
    getHome(),
    getNoor(),
    loadBranches(),
    loadSpecialties(),
  ])
  return {
    settings,
    appearance,
    home,
    noor,
    branches: booking.branches,
    specialties,
    logos: { light: toPicture(appearance.logoLight, LOGOS.light), dark: toPicture(appearance.logoDark, LOGOS.dark) },
    socials: socialLinks(settings),
  }
})
