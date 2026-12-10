'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

import { acceptInvite, newAccount } from '@/features/invites/accept-invite'
import { inviteToken, invitePath } from '@/features/invites/invite-token'
import { createRateLimiter } from '@/lib/rate-limit'
import { clientIp } from '@/lib/request'

const rateLimit = createRateLimiter({ limit: 8, windowMs: 60 * 60 * 1000 })

async function join(token: string, formData: FormData): Promise<string | null> {
  if (!rateLimit(clientIp(await headers()))) return 'busy'
  const form = newAccount.safeParse({
    name: formData.get('name'),
    email: formData.get('email'),
    password: formData.get('password'),
    confirm: formData.get('confirm'),
  })
  if (!form.success) return 'form'
  const result = await acceptInvite(token, form.data)
  return result.ok ? null : result.reason
}

export async function joinTeam(formData: FormData): Promise<void> {
  const token = inviteToken.safeParse(formData.get('token'))
  if (!token.success) redirect('/join/invalid')
  const problem = await join(token.data, formData)
  redirect(problem ? `${invitePath(token.data)}?problem=${problem}` : '/admin/login?joined=1')
}
