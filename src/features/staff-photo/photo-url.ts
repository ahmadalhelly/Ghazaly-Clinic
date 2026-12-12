// Versioned by the upload time, so a new photo shows at once while the old one stays cached.
export const staffPhotoUrl = (memberId: number, photoAt: string | null | undefined): string | null =>
  photoAt ? `/api/staff-photo/${memberId}?v=${Date.parse(photoAt)}` : null
