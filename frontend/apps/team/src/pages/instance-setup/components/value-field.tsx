import { PasswordField, TextareaField, TextField } from '@blacksmith/ui-kit'
import type { StepValue } from '@blacksmith/api'
import { VALUE_COPY } from '../utils'

interface Props {
  row: StepValue
  value: string
  error?: string
  onChange: (value: string) => void
}

/** One saved value. A secret is never shown back: left blank, the saved one is kept. A value the server sets is
 *  shown as set there and cannot be changed here. */
export function ValueField({ row, value, error, onChange }: Props) {
  const copy = VALUE_COPY[row.name] ?? { label: row.name }
  const isServer = row.source === 'server'
  const helper = isServer
    ? 'Set on the server, in its environment.'
    : row.secret && row.is_set
      ? 'Saved. Leave blank to keep it.'
      : copy.helper
  const props = {
    label: copy.label,
    helper,
    error,
    value,
    isRequired: row.required && !row.is_set,
    isDisabled: isServer,
  }
  if (copy.long) {
    return <TextareaField {...props} rows={6} fontFamily="mono" onChange={(event) => onChange(event.target.value)} />
  }
  if (row.secret) {
    return <PasswordField {...props} autoComplete="off" onChange={(event) => onChange(event.target.value)} />
  }
  return <TextField {...props} onChange={(event) => onChange(event.target.value)} />
}
