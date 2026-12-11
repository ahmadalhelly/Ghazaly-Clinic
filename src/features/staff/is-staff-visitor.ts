import config from '@payload-config'
import { cookies, headers } from 'next/headers'
import { getPayload } from 'payload'

import { verifiedStaff } from '@/features/two-factor/two-factor-service'

export async function isStaffVisitor(): Promise<boolean> {
  if (!(await cookies()).has('payload-token')) return false
  try {
    const payload = await getPayload({ config })
    return (await verifiedStaff(payload, await headers())) !== null
  } catch {
    return false
  }
}
