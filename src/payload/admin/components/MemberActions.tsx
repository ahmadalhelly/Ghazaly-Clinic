'use client'

import { SaveButton, toast, useConfig, useDocumentInfo } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

import { deleteMember, setMemberSuspended } from '../actions/security'

type FieldRights = true | Record<string, { update?: boolean } | true> | undefined

// Takes the place of the member page's save button: pause or turn back on (amber) and delete (red) sit next to "حفظ",
// instead of hiding in the three-dot menu. Each shows only to whoever may do it, and delete asks for a second press.
export function MemberActions() {
  const { id, docPermissions, savedDocumentData, initialData } = useDocumentInfo()
  const { config } = useConfig()
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const saved = (savedDocumentData ?? initialData) as { suspended?: boolean | null; name?: string } | undefined
  const [suspended, setSuspended] = useState(Boolean(saved?.suspended))
  const [armed, setArmed] = useState(false)
  const name = saved?.name ?? 'العضو'
  const fields = docPermissions?.fields as FieldRights
  const field = fields === true ? true : fields?.suspended
  const canPause = field === true || Boolean(field?.update)
  const canDelete = Boolean(docPermissions && 'delete' in docPermissions && docPermissions.delete)
  const exists = id !== undefined && id !== null

  const toggle = () =>
    startTransition(async () => {
      const next = !suspended
      const result = await setMemberSuspended({ id, suspended: next })
      if ('error' in result) {
        toast.error(result.error)
        return
      }
      setSuspended(next)
      toast.success(next ? `اتوقف حساب ${name}، ومش هيقدر يدخل لحد ما تشغّله.` : `اتشغّل حساب ${name} تاني.`)
      router.refresh()
    })

  const remove = () => {
    if (!armed) {
      setArmed(true)
      return
    }
    startTransition(async () => {
      const result = await deleteMember({ id })
      if ('error' in result) {
        setArmed(false)
        toast.error(result.error)
        return
      }
      toast.success(`اتحذف حساب ${name}.`)
      router.push(`${config.routes.admin}/team`)
    })
  }

  return (
    <div className="gz-member-actions">
      {exists && canPause && (
        <button type="button" className="gz-btn gz-btn--sm gz-btn--warn" disabled={pending} onClick={toggle}>
          {suspended ? 'تشغيل الحساب' : 'إيقاف مؤقت'}
        </button>
      )}
      {exists && canDelete && (
        <button
          type="button"
          className="gz-btn gz-btn--sm gz-btn--danger"
          data-armed={armed || undefined}
          disabled={pending}
          onClick={remove}
          onBlur={() => setArmed(false)}
        >
          {armed ? 'اضغط تاني للحذف' : 'حذف'}
        </button>
      )}
      <SaveButton />
    </div>
  )
}
