import { useState } from 'react'
import type { UseFormReturn } from 'react-hook-form'
import type { ServiceEditValues } from '../utils/service-edit-values'

type Field = keyof ServiceEditValues
/** What keeps the dialog open: the field it is about and why. */
export type EditDialogProblem = { field: Field; message: string } | null

/** Editing some of a service's fields in a dialog over its drawer: put back as they were when cancelled, and checked
 *  before it closes. */
export function useEditDialog(
  form: UseFormReturn<ServiceEditValues>,
  fields: readonly Field[],
  check: (values: ServiceEditValues) => EditDialogProblem,
) {
  const [kept, setKept] = useState<Partial<ServiceEditValues> | null>(null)
  const close = () => {
    fields.forEach((field) => form.clearErrors(field))
    setKept(null)
  }
  return {
    isOpen: kept !== null,
    open: () => setKept(Object.fromEntries(fields.map((field) => [field, form.getValues(field)]))),
    cancel: () => {
      fields.forEach((field) => form.setValue(field, kept?.[field] as never))
      close()
    },
    done: () => {
      const problem = check(form.getValues())
      if (problem) form.setError(problem.field, { message: problem.message })
      else close()
    },
  }
}
