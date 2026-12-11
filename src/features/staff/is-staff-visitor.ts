import config from '@payload-config'
import { cookies, headers } from 'next/headers'
import { getPayload } from 'payload'

export async function isStaffVisitor(): Promise<boolean> {
  if (!(await cookies()).has('payload-token')) return false
  try {
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: await headers() })
    return user?.collection === 'users'
  } catch {
    return false
  }
}
