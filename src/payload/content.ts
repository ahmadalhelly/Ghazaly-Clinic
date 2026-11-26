import config from '@payload-config'
import { getPayload } from 'payload'
import { cache } from 'react'

// One read per request for the globals the public site shares between sections.
// Reads go through access control (no overrideAccess), so only public fields come back.

export const getHome = cache(async () => (await getPayload({ config })).findGlobal({ slug: 'home', depth: 1 }))

export const getSiteSettings = cache(async () => (await getPayload({ config })).findGlobal({ slug: 'site-settings', depth: 1 }))

export const getAppearance = cache(async () => (await getPayload({ config })).findGlobal({ slug: 'appearance', depth: 1 }))

export const getNoor = cache(async () => (await getPayload({ config })).findGlobal({ slug: 'noor', depth: 0 }))
