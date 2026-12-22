import type { Metadata } from 'next'

import type { Picture } from '@/domain/media'

import { getEnv } from './env'

type PageSeo = {
  path: string
  title: string
  /** Typed for Google in the dashboard: used as is, without the clinic name after it. */
  exactTitle?: string | null
  description?: string | null
  image?: Picture | null
  noIndex?: boolean | null
}

export function siteUrl(path: string): string {
  return new URL(path, getEnv().SITE_URL).href
}

export function pageMetadata({ path, title, exactTitle, description, image, noIndex }: PageSeo): Metadata {
  const url = siteUrl(path)
  return {
    title: exactTitle ? { absolute: exactTitle } : title,
    description: description || undefined,
    alternates: { canonical: url },
    openGraph: {
      type: 'website',
      locale: 'ar_EG',
      url,
      title: exactTitle || title,
      description: description || undefined,
      images: image ? [{ url: siteUrl(image.src), width: image.width, height: image.height, alt: image.alt }] : undefined,
    },
    robots: noIndex ? { index: false } : undefined,
  }
}
