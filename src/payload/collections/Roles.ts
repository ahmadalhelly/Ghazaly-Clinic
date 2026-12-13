import type { CollectionConfig } from 'payload'

import { ALERT_EVENT_LABELS, ALERT_EVENTS } from '@/domain/alert'
import { PERMISSION_LABELS, PERMISSIONS } from '@/domain/permission'

import { isOwner, isStaff } from '../access/permissions'
import { alertRoleMembers } from '../alerts/permission-alerts'

export const Roles: CollectionConfig = {
  slug: 'roles',
  labels: { singular: 'دور', plural: 'الأدوار' },
  admin: { useAsTitle: 'name', group: 'الفريق', defaultColumns: ['name', 'permissions'] },
  access: { read: isStaff, create: isOwner, update: isOwner, delete: isOwner },
  hooks: { afterChange: [alertRoleMembers] },
  fields: [
    { name: 'name', label: 'اسم الدور', type: 'text', required: true, unique: true },
    { name: 'description', label: 'وصف قصير', type: 'text' },
    {
      name: 'permissions',
      label: 'يقدر يعمل إيه',
      type: 'select',
      hasMany: true,
      options: PERMISSIONS.map((value) => ({ value, label: PERMISSION_LABELS[value] })),
      admin: {
        description: 'يملك المالك جميع الصلاحيات دائمًا، وهذه الأدوار لبقية الفريق.',
        components: {
          Field: {
            path: '@/payload/admin/components/PermissionPicker#PermissionPicker',
            clientProps: { pickedTitle: 'الممنوحة', restTitle: 'المتاحة' },
          },
        },
      },
    },
    {
      name: 'alertEvents',
      label: 'تنبيهات الجرس',
      type: 'select',
      hasMany: true,
      options: ALERT_EVENTS.map((value) => ({ value, label: ALERT_EVENT_LABELS[value] })),
      admin: { description: 'فاضي = كل التنبيهات اللي تخص الصلاحيات اللي فوق.' },
    },
  ],
}
