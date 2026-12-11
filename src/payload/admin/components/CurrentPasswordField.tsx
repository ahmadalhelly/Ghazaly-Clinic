'use client'

import { FieldDescription, FieldError, FieldLabel, useField } from '@payloadcms/ui'
import type { TextFieldClientProps } from 'payload'

export function CurrentPasswordField({ field, path }: TextFieldClientProps) {
  const { value, setValue, showError, disabled } = useField<string>({ potentiallyStalePath: path })
  const description = field.admin?.description

  return (
    <div className="field-type password">
      <FieldLabel htmlFor={`field-${path}`} label={field.label} path={path} />
      <input
        id={`field-${path}`}
        type="password"
        className="gz-ltr"
        value={typeof value === 'string' ? value : ''}
        disabled={disabled}
        autoComplete="current-password"
        maxLength={200}
        onChange={(event) => setValue(event.target.value)}
      />
      {typeof description === 'string' && <FieldDescription description={description} path={path} />}
      {showError && <FieldError path={path} />}
    </div>
  )
}
