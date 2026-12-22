import type { Picture } from '@/domain/media'
import { DOCTOR_PHOTOS } from '@/lib/clinic-images'
import { pictureOf, sitePhoto } from '@/lib/media'
import type { Home } from '@/payload-types'

export type CareerStep = { id: string; period: string; title: string; place: string }

export type DoctorProfile = {
  name: string
  text: string
  quote: string
  photos: Picture[]
  facts: { label: string; value: string }[]
  story: string[]
  career: CareerStep[]
}

export function toDoctorProfile(home: Pick<Home, 'doctor'>): DoctorProfile {
  const doctor = home.doctor
  const uploads = [pictureOf(doctor?.photo), ...(doctor?.gallery ?? []).map(sitePhoto)].filter((photo) => photo !== null)
  return {
    name: doctor?.name?.trim() || 'د. محمد الغزالي',
    text: doctor?.text?.trim() ?? '',
    quote: doctor?.quote?.trim() ?? '',
    photos: uploads.length > 0 ? uploads.filter((photo, k) => uploads.findIndex((other) => other.src === photo.src) === k) : [DOCTOR_PHOTOS.office],
    facts: (doctor?.facts ?? []).map(({ label, value }) => ({ label, value })),
    story: (doctor?.story ?? '')
      .split(/\n\s*\n/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean),
    career: (doctor?.career ?? [])
      .filter((step) => step.title?.trim())
      .map(({ id, period, title, place }, k) => ({ id: id ?? String(k), period: period?.trim() ?? '', title, place: place?.trim() ?? '' })),
  }
}

// Until one of these is written the page only repeats the home section, so nothing links to it and Google skips it.
export function hasProfile(home: Pick<Home, 'doctor'>): boolean {
  const { story, career } = toDoctorProfile(home)
  return story.length > 0 || career.length > 0
}
