import { randomBytes } from 'node:crypto'

import type { CollectionBeforeChangeHook, CollectionConfig } from 'payload'

import { allowField } from '../access/permissions'
import { contentAccess } from '../access/content'
import { hidePhotosOfDeletedCase, syncPhotoVisibility } from '../hooks/case-photo-visibility'
import { requestPatientConsent } from '../hooks/request-patient-consent'
import { requirePublishPermission } from '../hooks/require-publish-permission'

type ConsentData = { consent?: { status?: string | null; expiresAt?: string | null } | null }

export function hasValidConsent(data: ConsentData, now = new Date()): boolean {
  const consent = data.consent
  if (consent?.status !== 'granted') return false
  return !consent.expiresAt || new Date(consent.expiresAt) > now
}

const blockPublishWithoutConsent: CollectionBeforeChangeHook = ({ data }) => {
  if (data._status === 'published' && !hasValidConsent(data)) return { ...data, _status: 'draft' }
  return data
}

const issueConsentToken: CollectionBeforeChangeHook = ({ data, operation }) => {
  if (operation === 'create' && !data.consent?.token) {
    return { ...data, consent: { ...data.consent, token: randomBytes(24).toString('base64url') } }
  }
  return data
}

export const CaseStudies: CollectionConfig = {
  slug: 'case-studies',
  labels: { singular: 'حالة قبل وبعد', plural: 'قبل وبعد' },
  orderable: true,
  admin: {
    useAsTitle: 'label',
    group: 'المحتوى',
    defaultColumns: ['label', 'procedure', 'branch', 'consent.status', '_status'],
    description: 'لا تُنشر الحالة إلا بموافقة سارية من المريض، وتُحذف من الموقع تلقائيًا عند انتهاء الموافقة.',
  },
  access: contentAccess,
  versions: { drafts: true, maxPerDoc: 20 },
  hooks: {
    beforeChange: [issueConsentToken, blockPublishWithoutConsent, requirePublishPermission],
    afterChange: [requestPatientConsent, syncPhotoVisibility],
    afterDelete: [hidePhotosOfDeletedCase],
  },
  fields: [
    { name: 'label', label: 'اسم داخلي', type: 'text', required: true, admin: { description: 'اسم داخلي للفريق، مثل: فيزر البطن · نوفمبر' } },
    { name: 'procedure', label: 'العملية', type: 'relationship', relationTo: 'procedures', required: true },
    {
      name: 'branch',
      label: 'الفرع',
      type: 'select',
      options: [
        { value: 'tanta', label: 'طنطا' },
        { value: 'tagamoa', label: 'التجمع' },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'before', label: 'قبل', type: 'upload', relationTo: 'media', required: true },
        { name: 'after', label: 'بعد', type: 'upload', relationTo: 'media', required: true },
      ],
    },
    {
      name: 'consent',
      label: 'موافقة المريض',
      type: 'group',
      fields: [
        {
          name: 'status',
          label: 'الحالة',
          type: 'select',
          defaultValue: 'pending',
          options: [
            { value: 'pending', label: 'مستنية موافقة' },
            { value: 'granted', label: 'موافق' },
            { value: 'revoked', label: 'رجع في موافقته' },
            { value: 'expired', label: 'انتهت' },
          ],
        },
        {
          name: 'patientPhone',
          label: 'موبايل المريض (لإرسال لينك الموافقة)',
          type: 'text',
          access: { read: allowField('patientData'), update: allowField('patientData') },
        },
        { name: 'grantedAt', label: 'اتوافق يوم', type: 'date', admin: { readOnly: true } },
        { name: 'expiresAt', label: 'تنتهي يوم', type: 'date' },
        {
          name: 'signedForm',
          label: 'ملف الموافقة',
          type: 'upload',
          relationTo: 'media',
          filterOptions: { purpose: { equals: 'consent' } },
          access: { read: allowField('patientData') },
        },
        { name: 'token', type: 'text', admin: { hidden: true }, access: { read: allowField('patientData'), update: () => false }, index: true },
      ],
    },
  ],
}
