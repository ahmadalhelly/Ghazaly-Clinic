import type { TextField } from 'payload'

export function slugField(source = 'title'): TextField {
  return {
    name: 'slug',
    label: 'الرابط',
    type: 'text',
    required: true,
    unique: true,
    index: true,
    admin: { position: 'sidebar', description: 'حروف إنجليزية وشرطات فقط، مثل: vaser-liposuction' },
    validate: (value: string | null | undefined) =>
      (typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) || 'حروف إنجليزي صغيرة وأرقام وشرطات بس',
    hooks: {
      beforeValidate: [
        ({ value, data }) => {
          if (value) return value
          const fallback = data?.[source]
          return typeof fallback === 'string' && /^[\x20-\x7E]+$/.test(fallback)
            ? fallback
                .toLowerCase()
                .trim()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-|-$/g, '')
            : value
        },
      ],
    },
  }
}
