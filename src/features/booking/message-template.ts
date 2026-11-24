export type TemplateValues = Partial<Record<'الاسم' | 'اليوم' | 'الساعة' | 'الفرع' | 'الخريطة' | 'الرابط', string>>

// Placeholders the clinic did not fill are dropped rather than sent to a patient as "{الاسم}".
export function fillTemplate(template: string, values: TemplateValues): string {
  return template
    .replace(/\{([^{}]+)\}/g, (_, key: string) => values[key as keyof TemplateValues] ?? '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim()
}
