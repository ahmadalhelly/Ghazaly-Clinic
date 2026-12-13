'use client'

import { PopupList, toast, useDocumentInfo } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

import { setMemberSuspended } from '../actions/security'

// Sits right after "حذف" in the member page's menu. It shows only to whoever may change the pause (the owner, or a manager
// for the members they manage), so a member never sees it on their own page.
export function SuspendMemberItem() {
  const { id, docPermissions, savedDocumentData, initialData } = useDocumentInfo()
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const saved = (savedDocumentData ?? initialData) as { suspended?: boolean | null; name?: string } | undefined
  const [suspended, setSuspended] = useState(Boolean(saved?.suspended))
  const fields = docPermissions?.fields as true | Record<string, { update?: boolean } | true> | undefined
  const field = fields === true ? true : fields?.suspended
  const allowed = field === true || Boolean(field?.update)
  if (id === undefined || id === null || !allowed) return null

  const toggle = () =>
    startTransition(async () => {
      const next = !suspended
      const result = await setMemberSuspended({ id, suspended: next })
      if ('error' in result) {
        toast.error(result.error)
        return
      }
      setSuspended(next)
      toast.success(next ? `اتوقف حساب ${saved?.name ?? 'العضو'}، ومش هيقدر يدخل لحد ما تشغّله.` : `اتشغّل حساب ${saved?.name ?? 'العضو'} تاني.`)
      router.refresh()
    })

  return (
    <PopupList.Button className="gz-suspend-item" disabled={pending} onClick={toggle}>
      {suspended ? 'تشغيل الحساب تاني' : 'إيقاف مؤقت'}
    </PopupList.Button>
  )
}
