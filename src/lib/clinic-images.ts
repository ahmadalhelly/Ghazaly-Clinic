import type { Picture } from '@/domain/media'

// The clinic's own pictures, shipped with the site until uploads in the dashboard replace them.
export const DOCTOR_PHOTOS = {
  banner: { src: '/images/banner.webp', alt: 'د. محمد الغزالي', width: 1200, height: 675 },
  office: { src: '/images/office.webp', alt: 'د. محمد الغزالي في عيادته', width: 900, height: 900 },
  casual: { src: '/images/casual.webp', alt: 'د. محمد الغزالي', width: 640, height: 640 },
} satisfies Record<string, Picture>

export const LOGOS = {
  light: { src: '/images/logo-black.webp', alt: 'شعار د. محمد الغزالي', width: 150, height: 240 },
  dark: { src: '/images/logo-white.webp', alt: 'شعار د. محمد الغزالي', width: 150, height: 240 },
} satisfies Record<string, Picture>
