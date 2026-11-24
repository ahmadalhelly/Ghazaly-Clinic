'use client'

import { FieldError, FieldLabel, useField } from '@payloadcms/ui'
import type { TextFieldClientProps } from 'payload'

import { isHexColor } from '@/lib/contrast'

export function ColorField({ field, path }: TextFieldClientProps) {
  const { value, setValue, showError, disabled } = useField<string>({ potentiallyStalePath: path })
  const current = typeof value === 'string' ? value : ''

  return (
    <div className="field-type gz-color">
      <FieldLabel htmlFor={`field-${path}`} label={field.label} required={field.required} path={path} />
      <div className="gz-form">
        <input
          type="color"
          aria-label={typeof field.label === 'string' ? field.label : field.name}
          value={isHexColor(current) ? current : '#000000'}
          disabled={disabled}
          onChange={(event) => setValue(event.target.value.toUpperCase())}
        />
        <input
          id={`field-${path}`}
          className="gz-ltr"
          value={current}
          disabled={disabled}
          maxLength={7}
          spellCheck={false}
          onChange={(event) => setValue(event.target.value.trim())}
        />
      </div>
      {showError && <FieldError path={path} />}
    </div>
  )
}
