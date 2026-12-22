import config from '@payload-config'
import { getPayload } from 'payload'
import { cache } from 'react'

// One read per request for the globals the public site shares between sections.
// The local API skips access control by default; these reads opt back in so only public data comes out.

export const getHome = cache(async () => (await getPayload({ config })).findGlobal({ slug: 'home', depth: 1, overrideAccess: false }))

export const getSiteSettings = cache(async () =>
  (await getPayload({ config })).findGlobal({ slug: 'site-settings', depth: 1, overrideAccess: false }),
)

export const getAppearance = cache(async () => (await getPayload({ config })).findGlobal({ slug: 'appearance', depth: 1, overrideAccess: false }))

export const getMarketing = cache(async () => (await getPayload({ config })).findGlobal({ slug: 'marketing', depth: 0, overrideAccess: false }))

export const getNoor = cache(async () => (await getPayload({ config })).findGlobal({ slug: 'noor', depth: 0, overrideAccess: false }))
