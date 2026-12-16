import type { FieldValues, UseFormReturn } from 'react-hook-form'
import type { DocumentValues } from '../types'

/** A form's values as an assistant writes into them: what is saved stays its default, so the write reads as a change. */
export function formValues<V extends FieldValues>(form: UseFormReturn<V>): DocumentValues<V> {
  return { get: () => form.getValues(), put: (next) => form.reset(next, { keepDefaultValues: true }) }
}
