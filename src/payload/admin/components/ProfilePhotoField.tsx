'use client'

import { useDocumentInfo, useFormFields } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { useRef, useState, useTransition } from 'react'

import { staffPhotoUrl } from '@/features/staff-photo/photo-url'

import { removeProfilePhoto, saveProfilePhoto } from '../actions/profile-photo'
import { Avatar } from '../ui/Status'

const MAX_SIDE = 512

// Phone photos are several megabytes; shrinking them first keeps the upload small and quick.
async function shrink(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * scale)
    canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    bitmap.close()
    return await new Promise((resolve) => canvas.toBlob((blob) => resolve(blob ?? file), 'image/jpeg', 0.9))
  } catch {
    return file
  }
}

export function ProfilePhotoField() {
  const { id } = useDocumentInfo()
  const name = useFormFields(([fields]) => fields.name?.value)
  const savedAt = useFormFields(([fields]) => fields.photoAt?.value)
  const memberId = typeof id === 'number' ? id : Number(id)
  const [photo, setPhoto] = useState<string | null>(() => staffPhotoUrl(memberId, typeof savedAt === 'string' ? savedAt : null))
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const input = useRef<HTMLInputElement>(null)
  const router = useRouter()

  const apply = (result: Awaited<ReturnType<typeof removeProfilePhoto>>) => {
    if ('error' in result) return setError(result.error)
    setError(null)
    setPhoto(result.photo)
    router.refresh()
  }

  const upload = (file: File) =>
    startTransition(async () => {
      const form = new FormData()
      form.set('member', String(memberId))
      form.set('photo', new File([await shrink(file)], 'photo.jpg', { type: 'image/jpeg' }))
      apply(await saveProfilePhoto(form))
    })

  return (
    <div className="field-type gz-photo-field">
      <span className="gz-photo-field__preview">
        <Avatar name={typeof name === 'string' ? name : ''} photo={photo} />
      </span>
      <div className="gz-photo-field__body">
        <b>الصورة الشخصية</b>
        <small>بتظهر للفريق بس، مكان أول حرف من الاسم.</small>
        <div className="gz-photo-field__actions">
          <button type="button" className="gz-btn gz-btn--ghost gz-btn--sm" disabled={pending} onClick={() => input.current?.click()}>
            {pending ? 'لحظة…' : photo ? 'غيّر الصورة' : 'ارفع صورة'}
          </button>
          {photo && (
            <button
              type="button"
              className="gz-btn gz-btn--ghost gz-btn--sm"
              disabled={pending}
              onClick={() => startTransition(async () => apply(await removeProfilePhoto(memberId)))}
            >
              شيل الصورة
            </button>
          )}
        </div>
        {error && <small className="gz-photo-field__error">{error}</small>}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) upload(file)
        }}
      />
    </div>
  )
}
