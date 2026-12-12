'use server'

import { z } from 'zod'

import { encodeStaffPhoto } from '@/features/staff-photo/encode-photo'
import { staffPhotoUrl } from '@/features/staff-photo/photo-url'

import { can } from '../../access/permissions'
import { canManageMember } from '../member-access'
import { currentSession } from '../session'

export type PhotoResult = { photo: string | null } | { error: string }

const memberId = z.coerce.number().int().positive()

// Everyone sets their own photo; whoever manages the team can also set it for the people they manage.
async function editablePhotoOwner(rawId: unknown) {
  const parsed = memberId.safeParse(rawId)
  if (!parsed.success) return null
  const { payload, user } = await currentSession()
  if (!user) return null
  if (parsed.data === user.id) return { payload, id: user.id }
  if (!can(user, 'team') || !(await canManageMember(payload, user, parsed.data))) return null
  return { payload, id: parsed.data }
}

async function storePhoto(target: NonNullable<Awaited<ReturnType<typeof editablePhotoOwner>>>, photo: string | null): Promise<PhotoResult> {
  const photoAt = photo ? new Date().toISOString() : null
  await target.payload.update({
    collection: 'users',
    id: target.id,
    data: { photo, photoAt },
    overrideAccess: true,
    context: { skipAudit: true },
  })
  return { photo: staffPhotoUrl(target.id, photoAt) }
}

export async function saveProfilePhoto(formData: FormData): Promise<PhotoResult> {
  const target = await editablePhotoOwner(formData.get('member'))
  if (!target) return { error: 'مش مسموح لك تغيّر الصورة دي' }
  const file = formData.get('photo')
  const photo = file instanceof File ? await encodeStaffPhoto(file) : null
  if (!photo) return { error: 'الصورة لازم تكون JPG أو PNG أو WebP' }
  return storePhoto(target, photo)
}

export async function removeProfilePhoto(member: number): Promise<PhotoResult> {
  const target = await editablePhotoOwner(member)
  if (!target) return { error: 'مش مسموح لك تغيّر الصورة دي' }
  return storePhoto(target, null)
}
