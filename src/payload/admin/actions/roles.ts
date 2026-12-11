'use server'

import { revalidatePath } from 'next/cache'

import { ROLE_PRESETS } from '@/domain/role-presets'

import { requireOwner } from '../session'

// Adds the ready-made roles that are missing by name; existing roles are left exactly as the owner edited them.
export async function addPresetRoles(): Promise<void> {
  const { payload, user } = await requireOwner()
  const { docs } = await payload.find({ collection: 'roles', limit: 200, depth: 0, select: { name: true }, overrideAccess: false, user })
  const taken = new Set(docs.map((role) => role.name.trim()))
  for (const preset of ROLE_PRESETS.filter((item) => !taken.has(item.name))) {
    await payload.create({ collection: 'roles', data: preset, overrideAccess: false, user })
  }
  revalidatePath(`${payload.config.routes.admin}/team`)
}
